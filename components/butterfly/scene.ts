import * as THREE from "three";
import { BODY_BOX } from "./art";

/**
 * WebGL butterfly.
 *
 * World units are CSS pixels (camera framed so z = 0 maps 1:1 to the screen,
 * y up). The butterfly is modelled in "specimen" units (the 1200 x 1200 space
 * the art is painted in) and scaled by `s` px per unit.
 *
 * Each wing is a finely subdivided plane hinged on the body axis. A vertex
 * shader bends it: the stroke angle grows along the span (tips trail the root,
 * driven by wing velocity) and twists along the chord (the trailing edge
 * lags). Normals are rebuilt from the same curve so lighting follows the bend.
 */

const WING_HEAD = /* glsl */ `
uniform float uAngle;  // root stroke angle (rad), + = raised toward camera
uniform float uFlex;   // extra angle at the tip (rad), quadratic along span
uniform float uTwist;  // extra angle at tip x trailing edge (rad)
uniform float uSide;   // 1 = left wing, -1 = right wing (mirrored)
uniform float uLift;   // stacking offset so forewing sits over hindwing
uniform float uRootY;  // chord origin (specimen units)
uniform float uDepth;  // z compression to keep perspective consistent at any size

float wingTheta(float s, float c) { return uAngle + uFlex * s * s + uTwist * s * c; }

vec3 wingDeform(vec3 p) {
  float d = -p.x;                       // distance from the hinge, 0..600
  float c = (p.y - uRootY) / 600.0;     // chord coordinate (negative = trailing)
  float ds = d / 10.0;
  float x = 0.0;
  float z = 0.0;
  for (int i = 0; i < 10; i++) {
    float t = wingTheta((float(i) + 0.5) * ds / 600.0, c);
    x += cos(t) * ds;
    z += sin(t) * ds;
  }
  return vec3(-x * uSide, p.y, z * uDepth + uLift);
}

vec3 wingNormal(vec3 p) {
  float t = wingTheta(-p.x / 600.0, (p.y - uRootY) / 600.0);
  return normalize(vec3(uSide * sin(t) * uDepth, 0.0, cos(t)));
}
`;

type WingUniforms = {
  uAngle: { value: number };
  uFlex: { value: number };
  uTwist: { value: number };
  uSide: { value: number };
  uLift: { value: number };
  uRootY: { value: number };
  uDepth: { value: number };
};

function inject(material: THREE.Material, uniforms: WingUniforms, key: string) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${WING_HEAD}`)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = wingNormal( position );")
      .replace(
        "#include <begin_vertex>",
        "vec3 transformed = wingDeform( position );\n#ifdef USE_ALPHAHASH\n\tvPosition = vec3( position );\n#endif",
      );
  };
  material.customProgramCacheKey = () => key;
}

export type Frame = {
  x: number; // screen px
  y: number;
  s: number; // px per specimen unit
  rot: number; // deg, clockwise on screen
  pitch: number; // deg
  roll: number; // deg
  fore: number; // deg
  hind: number;
  foreVel: number; // deg / s
  hindVel: number;
  alt: number; // height above the paper, px
  shadow: number; // shadow opacity
};

const SPAN = 1092;
const FOV = 20;
const LIGHT_DIR = new THREE.Vector3(-0.42, 0.52, 1).normalize();

export class ButterflyScene {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10000);
  private root = new THREE.Group();
  private rig = new THREE.Group();
  private key: THREE.DirectionalLight;
  private paper: THREE.Mesh;
  private paperMat: THREE.ShadowMaterial;
  private wings: { fore: WingUniforms[]; hind: WingUniforms[] } = { fore: [], hind: [] };
  private disposables: { dispose(): void }[] = [];
  private vw = 1;
  private vh = 1;
  private dist = 1;
  private maxDpr = 1.5;
  lowPower = false;
  private shadowBoost = 1;
  /** where the light comes from; shadows fall the other way */
  readonly light = LIGHT_DIR.clone();

  constructor(textures: { fore: HTMLCanvasElement; hind: HTMLCanvasElement; body: HTMLCanvasElement }) {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: process.env.NODE_ENV !== "production", // lets dev tools capture stills
    });
    renderer.setClearColor(0xffffff, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap; // filtered, soft-edged via shadow.radius; no extra blur passes
    this.renderer = renderer;

    // Many integrated GPUs get no multisampling whatever we ask for, and the wings
    // would be cut out with a saw. There, blend the soft edge the texture already has.
    const gl = renderer.getContext();
    const edge = gl.getParameter(gl.SAMPLES) > 1 ? { alphaTest: 0.5, alphaToCoverage: true } : { alphaTest: 0.04, transparent: true };

    const aniso = renderer.capabilities.getMaxAnisotropy();
    const tex = (c: HTMLCanvasElement) => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = aniso;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      this.disposables.push(t);
      return t;
    };
    const foreTex = tex(textures.fore);
    const hindTex = tex(textures.hind);
    const bodyTex = tex(textures.body);

    /* ---- lights ---- */
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xeee6dc, 1.35));
    const key = new THREE.DirectionalLight(0xfffaf2, 2.25);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 3;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.5;
    this.scene.add(key, key.target);
    this.key = key;

    /* ---- the paper: invisible except for the shadow it catches ---- */
    this.paperMat = new THREE.ShadowMaterial({ color: 0x2a1e14, opacity: 0.2 });
    this.paper = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.paperMat);
    this.paper.receiveShadow = true;
    this.scene.add(this.paper);
    this.disposables.push(this.paperMat, this.paper.geometry);

    /* ---- wings ---- */
    // The wing shader supplies the fine curvature. This denser-than-needed
    // mesh was paying for invisible subdivisions on every colour and shadow
    // pass; this keeps the silhouette smooth while making flight cheaper.
    const geoL = new THREE.PlaneGeometry(600, 1200, 48, 96);
    geoL.translate(-300, 0, 0); // hinge on x = 0, wing extends to -600
    const geoR = geoL.clone(); // mirrored in the shader, so flip the winding
    const idx = geoR.index!;
    for (let i = 0; i < idx.count; i += 3) {
      const b = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, b);
    }
    this.disposables.push(geoL, geoR);

    const makeWing = (map: THREE.Texture, side: 1 | -1, kind: "fore" | "hind") => {
      const u: WingUniforms = {
        uAngle: { value: 0 },
        uFlex: { value: 0 },
        uTwist: { value: 0 },
        uSide: { value: side },
        uLift: { value: kind === "fore" ? 1.5 : 0 },
        uRootY: { value: kind === "fore" ? 2 : -50 },
        uDepth: { value: 1 },
      };
      const mat = new THREE.MeshPhysicalMaterial({
        map,
        side: THREE.DoubleSide,
        ...edge,
        roughness: 0.62,
        metalness: 0,
        sheen: 0.55,
        sheenRoughness: 0.4,
        sheenColor: new THREE.Color(0xfff6ea),
        specularIntensity: 0.35,
        iridescence: 0.1,
        iridescenceIOR: 1.3,
        iridescenceThicknessRange: [80, 240],
      });
      inject(mat, u, "wing-phys");
      const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
      inject(depth, u, "wing-depth");
      const mesh = new THREE.Mesh(side === 1 ? geoL : geoR, mat);
      mesh.customDepthMaterial = depth;
      mesh.castShadow = true;
      mesh.frustumCulled = false; // the shader moves vertices outside the plane's bounds
      mesh.renderOrder = kind === "fore" ? 2 : 1;
      this.rig.add(mesh);
      this.wings[kind].push(u);
      this.disposables.push(mat, depth);
    };
    makeWing(hindTex, 1, "hind");
    makeWing(hindTex, -1, "hind");
    makeWing(foreTex, 1, "fore");
    makeWing(foreTex, -1, "fore");

    /* ---- body ---- */
    const bodyGeo = new THREE.PlaneGeometry(BODY_BOX.w, BODY_BOX.h);
    const bodyMat = new THREE.MeshStandardMaterial({
      map: bodyTex,
      ...edge,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    const bodyDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: bodyTex, alphaTest: 0.5 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.customDepthMaterial = bodyDepth;
    body.castShadow = true;
    body.renderOrder = 3;
    // body box centre in specimen space -> world (specimen y grows downward)
    body.position.set(BODY_BOX.x + BODY_BOX.w / 2 - 600, 600 - (BODY_BOX.y + BODY_BOX.h / 2), 5);
    this.rig.add(body);
    this.disposables.push(bodyGeo, bodyMat, bodyDepth);

    this.root.add(this.rig);
    this.scene.add(this.root);
  }

  resize(vw: number, vh: number, dpr: number) {
    this.vw = vw;
    this.vh = vh;
    this.renderer.setPixelRatio(Math.min(dpr, this.maxDpr));
    this.renderer.setSize(vw, vh, false);
    this.dist = vh / 2 / Math.tan(((FOV / 2) * Math.PI) / 180);
    this.camera.aspect = vw / vh;
    this.camera.position.set(0, 0, this.dist);
    this.camera.near = this.dist * 0.05;
    this.camera.far = this.dist * 4;
    this.camera.updateProjectionMatrix();
  }

  render(f: Frame) {
    const deg = Math.PI / 180;
    const size = SPAN * f.s;
    const bx = f.x - this.vw / 2;
    const by = this.vh / 2 - f.y;

    this.root.position.set(bx, by, 0);
    this.root.rotation.z = -f.rot * deg;
    this.root.scale.setScalar(f.s);
    this.rig.rotation.set(-f.pitch * deg, f.roll * deg, 0);

    // keep perspective consistent: big butterflies get their depth compressed
    // Keep enough depth on the oversized landing butterfly for its banking and
    // wing shadows to read as dimensional, rather than flattening into art.
    const depth = Math.min(1.1, Math.max(0.42, (this.dist * 0.5) / Math.max(size, 1)));
    const setWing = (u: WingUniforms, angle: number, vel: number, twist: number) => {
      u.uAngle.value = angle * deg;
      // tips trail the root: the faster the stroke, the more the wing bends
      u.uFlex.value = Math.max(-0.75, Math.min(0.75, -vel * deg * 0.042));
      u.uTwist.value = Math.max(-0.45, Math.min(0.45, -vel * deg * twist));
      u.uDepth.value = depth;
    };
    this.wings.fore.forEach((u) => setWing(u, f.fore, f.foreVel, 0.024));
    this.wings.hind.forEach((u) => setWing(u, f.hind, f.hindVel, 0.016));

    // paper sits below the butterfly; the gap is the cast shadow's offset
    const h = f.alt;
    this.paper.position.set(bx, by, -h);
    this.paper.scale.set(this.vw * 6, this.vh * 6, 1);
    this.paperMat.opacity = Math.min(0.9, f.shadow * this.shadowBoost);

    // fit the shadow camera tightly around the butterfly
    const reach = h + size + 200;
    this.key.target.position.set(bx, by, -h);
    this.key.position.copy(this.key.target.position).addScaledVector(this.light, reach);
    const cam = this.key.shadow.camera;
    // tight bounds = sharp shadow from a small map (PCF has no edge seam)
    const half = size * 0.85 + h * 1.2 + 40;
    cam.left = -half;
    cam.right = half;
    cam.top = half;
    cam.bottom = -half;
    cam.near = 1;
    cam.far = reach * 2 + size;
    cam.updateProjectionMatrix();

    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Compile the shaders before the first frame, in the background where the
   * driver allows it, so the page never freezes when the butterfly appears.
   */
  async warm() {
    try {
      await this.renderer.compileAsync(this.scene, this.camera);
    } catch {
      // older drivers: the first frame compiles instead
    }
  }

  /** By night the shadow is pure black and a little stronger, so it still reads on dark paper. */
  setNight(night: boolean) {
    this.shadowBoost = night ? 2.1 : 1;
    this.paperMat.color.set(night ? 0x000000 : 0x2a1e14);
  }

  /** Lighter rendering for weaker devices: no cast shadow, and 1x pixels (2x on phones: small canvas, dense screen). */
  setLowPower() {
    if (this.lowPower) return;
    this.lowPower = true;
    this.maxDpr = window.innerWidth < 768 ? 2 : 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.maxDpr));
    this.renderer.setSize(this.vw, this.vh, false);
    this.key.castShadow = false; // skips the shadow pass entirely
    this.paper.visible = false;
  }

  dispose() {
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
  }
}
