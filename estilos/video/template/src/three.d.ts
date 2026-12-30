// The template runs on three.js 0.160, which ships no types. What the 3D screens take from it, loose on purpose: a class
// is a class (so it can be a type), and everything inside it is `any`.
declare module "three" {
  class Solto {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    constructor(...args: any[]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [campo: string]: any;
  }
  export class BoxGeometry extends Solto {}
  export class BufferGeometry extends Solto {}
  export class CanvasTexture extends Solto {}
  export class CapsuleGeometry extends Solto {}
  export class CatmullRomCurve3 extends Solto {}
  export class CircleGeometry extends Solto {}
  export class Color extends Solto {}
  export class CylinderGeometry extends Solto {}
  export class DirectionalLight extends Solto {}
  export class Euler extends Solto {}
  export class ExtrudeGeometry extends Solto {}
  export class Float32BufferAttribute extends Solto {}
  export class Group extends Solto {}
  export class LatheGeometry extends Solto {}
  export class Material extends Solto {}
  export class Matrix4 extends Solto {}
  export class Mesh extends Solto {}
  export class MeshBasicMaterial extends Solto {}
  export class MeshPhysicalMaterial extends Solto {}
  export class MeshStandardMaterial extends Solto {}
  export class Object3D extends Solto {}
  export class OrthographicCamera extends Solto {}
  export class PMREMGenerator extends Solto {}
  export class PerspectiveCamera extends Solto {}
  export class PlaneGeometry extends Solto {}
  export class PointLight extends Solto {}
  export class Points extends Solto {}
  export class Quaternion extends Solto {}
  export class Scene extends Solto {}
  export class ShaderMaterial extends Solto {}
  export class Shape extends Solto {}
  export class ShapeGeometry extends Solto {}
  export class SphereGeometry extends Solto {}
  export class Texture extends Solto {}
  export class TextureLoader extends Solto {}
  export class TorusGeometry extends Solto {}
  export class TubeGeometry extends Solto {}
  export class Vector2 extends Solto {}
  export class Vector3 extends Solto {}
  export class WebGLRenderTarget extends Solto {}
  export class WebGLRenderer extends Solto {}
  export const AdditiveBlending: any;
  export const BackSide: any;
  export const DoubleSide: any;
  export const HalfFloatType: any;
  export const LinearSRGBColorSpace: any;
  export const NoBlending: any;
  export const SRGBColorSpace: any;
}
declare module "three/examples/jsm/geometries/RoundedBoxGeometry.js" {
  import { BufferGeometry } from "three";
  export class RoundedBoxGeometry extends BufferGeometry {}
}
