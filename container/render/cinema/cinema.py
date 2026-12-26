"""O que a cena pode importar (`import cinema`): o formato pedido e o que o Blender 5 complica à toa.

Nada aqui desenha um assunto: a cena é do agente. Medidas em metros, tempo em segundos.
"""
import bpy, math, os, re
from mathutils import Vector

FPS, L, A, PASTA = 24, 1080, 1920, '.'

def preparar(p):
    global FPS, L, A, PASTA
    FPS, L, A, PASTA = p['fps'], p['largura'], p['altura'], os.path.dirname(p['cena'])

def arquivo(nome):
    """Um arquivo ao lado da cena (foto, textura, .glb)."""
    c = os.path.join(PASTA, nome)
    if not os.path.exists(c): raise FileNotFoundError('não achei %s ao lado da cena' % nome)
    return c

def q(t):
    """O segundo t em quadro do Blender (o 1º é 1)."""
    return 1 + t * FPS

def curvas(dono):
    """As fcurves de um bloco: no Blender 5 elas moram em action.layers[].strips[].channelbags[]."""
    ad = getattr(dono, 'animation_data', None)
    if not ad or not ad.action: return []
    return [f for l in ad.action.layers for s in l.strips for b in s.channelbags for f in b.fcurves]

def chaves(dono, prop, pontos, jeito='suave', indice=-1):
    """Anima uma propriedade: chaves(cam, 'location', [(0, (0,-9,2)), (3, (0,-4,1.7))]).

    jeito: suave (sai e chega devagar em cada ponto) · corrido (passa pelos pontos sem parar) · linear · seco (troca na hora).
    """
    for t, v in pontos:
        setattr(dono, prop, v) if indice < 0 else getattr(dono, prop).__setitem__(indice, v)
        dono.keyframe_insert(prop, frame=q(t), index=indice)
    for f in curvas(dono):
        if f.data_path != prop: continue
        for k in f.keyframe_points:
            k.interpolation = {'linear': 'LINEAR', 'seco': 'CONSTANT'}.get(jeito, 'BEZIER')
            if jeito == 'corrido': k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED' if len(pontos) < 3 else 'AUTO'
            elif jeito == 'suave': k.easing = 'AUTO'; k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'
        f.update()

def camera(lente=35, abertura=2.8, foco=None):
    """Câmera com um alvo: mova `cam` e `alvo` (os dois animam), e a lente em `cam.data.lens`. Foco no alvo, ou em `foco`."""
    c = bpy.data.cameras.new('camera'); cam = bpy.data.objects.new('camera', c); bpy.context.collection.objects.link(cam)
    alvo = bpy.data.objects.new('alvo', None); bpy.context.collection.objects.link(alvo)
    k = cam.constraints.new('TRACK_TO'); k.target = alvo; k.track_axis = 'TRACK_NEGATIVE_Z'; k.up_axis = 'UP_Y'
    c.lens = lente; c.clip_start = .01; c.clip_end = 20000; c.dof.use_dof = True; c.dof.aperture_fstop = abertura; c.dof.focus_object = foco or alvo
    bpy.context.scene.camera = cam
    return cam, alvo

def treme(cam, forca=.02, velocidade=1.0, de=0, ate=None):
    """Câmera na mão: um tremor pequeno na posição. 0,01 respira · 0,05 corre · 0,2 explosão. Chame depois das chaves da câmera."""
    if not curvas(cam): cam.keyframe_insert('location', frame=1)
    for i, f in enumerate(x for x in curvas(cam) if x.data_path == 'location'):
        n = f.modifiers.new('NOISE'); n.strength = forca * 2; n.scale = FPS / (2.2 * velocidade); n.phase = 17.3 * (i + 1); n.depth = 2
        if ate is not None: n.use_restricted_range = True; n.frame_start = q(de); n.frame_end = q(ate); n.blend_in = n.blend_out = min(6, (ate - de) * FPS / 4)

def visivel(ob, de, ate):
    """O objeto só existe entre dois segundos."""
    for t, some in ((0, de > 0), (de, False), (ate, True)):
        ob.hide_render = some; ob.keyframe_insert('hide_render', frame=q(t))
    for f in curvas(ob):
        if f.data_path == 'hide_render':
            for k in f.keyframe_points: k.interpolation = 'CONSTANT'

def pessoa(caminho, altura=1.75, em=(0, 0, 0), comeca=0, luz=0.0, quadros=None):
    """Uma pessoa recortada (foto PNG sem fundo, ou a pasta com a sequência de PNGs) em pé na cena, virada para -Y.

    `altura` = a do quadro inteiro em metros; os pés ficam em `em`. Recebe a luz da cena; `luz` 0 a 1 mistura a luz da própria foto.
    """
    seq = None
    if os.path.isdir(caminho):
        seq = sorted(f for f in os.listdir(caminho) if f.lower().endswith('.png'))
        if not seq: raise FileNotFoundError('a pasta %s não tem PNG' % caminho)
        im = bpy.data.images.load(os.path.join(caminho, seq[0]))
    else: im = bpy.data.images.load(caminho)
    w, h = im.size  # lido antes de virar sequência: depois o Blender responde 0
    if not w: raise ValueError('o Blender não abriu a imagem %s' % caminho)
    if seq: im.source = 'SEQUENCE'
    larg = altura * w / h
    me = bpy.data.meshes.new('pessoa'); me.from_pydata([(-larg / 2, 0, 0), (larg / 2, 0, 0), (larg / 2, 0, altura), (-larg / 2, 0, altura)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new(); [setattr(uv.data[i], 'uv', c) for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]
    ob = bpy.data.objects.new('pessoa', me); bpy.context.collection.objects.link(ob); ob.location = em
    m = bpy.data.materials.new('pessoa'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    t = n.new('ShaderNodeTexImage'); t.image = im; t.extension = 'CLIP'
    if seq:
        num = int(re.findall(r'\d+', seq[0])[-1]); u = t.image_user; u.frame_duration = quadros or len(seq); u.frame_start = round(q(comeca)); u.frame_offset = num - 1; u.use_auto_refresh = True
    l.new(t.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .75
    if luz: l.new(t.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = luz
    l.new(t.outputs['Alpha'], b.inputs['Alpha']); me.materials.append(m)
    return ob
