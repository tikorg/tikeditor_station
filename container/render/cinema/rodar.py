# Roda DENTRO do Blender: carrega a cena do agente (`cena.py`), acerta o motor e desenha os quadros pedidos.
#   blender -b --factory-startup --python rodar.py -- <pedido.json>
# O que é da cena (câmera, luz, material, mundo, a curva da cor) fica como a cena deixou. O que é do motor
# (tamanho, amostras, placa, formato, borrão) é daqui, para a prova e o filme serem a mesma cena.
import bpy, sys, os, json, time, traceback, importlib.util

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
P = json.load(open(sys.argv[sys.argv.index('--') + 1], encoding='utf-8'))

def diz(tipo, **k): print('CINEMA ' + json.dumps({'tipo': tipo, **k}, ensure_ascii=False), flush=True)

def placa():
    """A placa que existir; sem nenhuma, o processador (muito mais lento: quem chamou decide)."""
    p = bpy.context.preferences.addons['cycles'].preferences
    for tipo in P.get('placas') or ('OPTIX', 'CUDA', 'METAL', 'HIP', 'ONEAPI'):
        try: p.compute_device_type = tipo; p.get_devices()
        except Exception: continue
        achou = [d for d in p.devices if d.type == tipo]
        if achou:
            for d in p.devices: d.use = d.type == tipo
            return tipo, achou[0].name
    return None, None

def linha_do_erro(cena):
    tb = [f for f in traceback.extract_tb(sys.exc_info()[2]) if os.path.abspath(f.filename) == os.path.abspath(cena)]
    return tb[-1].lineno if tb else None

try:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S = bpy.context.scene
    S.render.fps = P['fps']; S.render.resolution_x, S.render.resolution_y = P['largura'], P['altura']
    import cinema
    cinema.preparar(P)
    sys.path.insert(0, os.path.dirname(P['cena']))
    esp = importlib.util.spec_from_file_location('cena', P['cena']); cena = importlib.util.module_from_spec(esp); esp.loader.exec_module(cena)
    dur = float(getattr(cena, 'DURACAO', 0))
    if not dur: raise ValueError('a cena não diz DURACAO (em segundos)')
    if not hasattr(cena, 'montar'): raise ValueError('a cena não tem a função montar()')
    t0 = time.time(); cena.montar(); S = bpy.context.scene
    if not S.camera: raise ValueError('a cena não tem câmera: crie uma e ponha em bpy.context.scene.camera')
    total = max(1, round(dur * P['fps'])); S.frame_start, S.frame_end = 1, total
    tipo, nome = (None, None) if P.get('semPlaca') else placa()
    S.render.engine = 'CYCLES'; y = S.cycles; y.device = 'GPU' if tipo else 'CPU'
    y.samples = P['amostras']; y.use_adaptive_sampling = True; y.adaptive_threshold = .02 if P['modo'] == 'filme' else .08
    # Fogo ou fumaça que toma a tela leva minutos por quadro para uma diferença que ninguém vê (medido: 122 s contra 10 s).
    y.time_limit = P.get('tetoQuadro', 0)
    y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'
    try: y.denoising_use_gpu = bool(tipo)
    except Exception: pass
    if P.get('limpezaRapida'):
        # The cloud GPU machine has 2 processors and no denoiser on its card: 39 s a frame the usual way, under 2 this one.
        y.denoising_use_gpu = False; y.denoising_prefilter = 'NONE'; y.denoising_quality = 'FAST'
    if y.sample_clamp_indirect == 0: y.sample_clamp_indirect = 6
    R = S.render; R.resolution_x, R.resolution_y, R.resolution_percentage = P['largura'], P['altura'], P['pct']
    R.use_persistent_data = True; R.film_transparent = False if not P.get('semFundo') else True
    R.image_settings.file_format = 'PNG' if P.get('semFundo') else 'JPEG'
    if not P.get('semFundo'): R.image_settings.quality = 95
    else: R.image_settings.color_mode = 'RGBA'
    R.use_motion_blur = getattr(cena, 'BORRAO', True); R.motion_blur_shutter = float(getattr(cena, 'OBTURADOR', .5))
    faltam = [i.name for i in bpy.data.images if i.source in ('FILE', 'SEQUENCE') and i.filepath and not i.packed_file and not os.path.exists(bpy.path.abspath(i.filepath))]
    diz('montada', segundos=round(time.time() - t0, 1), quadros=total, duracao=dur, placa=nome, motor=tipo,
        objetos=len(S.objects), faces=sum(len(o.data.polygons) for o in S.objects if o.type == 'MESH'), luzes=sum(o.type == 'LIGHT' for o in S.objects), imagensQueFaltam=faltam[:8])
    cada = getattr(cena, 'quadro', None)
    for q in P['quadros']:
        if q < 1 or q > total: continue
        t1 = time.time(); S.frame_set(q)
        if cada: cada((q - 1) / P['fps']); bpy.context.view_layer.update()
        R.filepath = os.path.join(P['saida'], '%05d%s' % (q, '.png' if P.get('semFundo') else '.jpg')); bpy.ops.render.render(write_still=True)
        diz('quadro', n=q, segundos=round(time.time() - t1, 2))
    diz('fim')
except Exception as e:
    diz('erro', mensagem='%s: %s' % (type(e).__name__, str(e)[:600]), linha=linha_do_erro(P['cena'])); sys.stdout.flush(); os._exit(3)
