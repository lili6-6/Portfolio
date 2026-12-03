import { onFixedEffects } from '../scene/fixed-effects.js';
import { layout as filmLayout } from '../scene/layout.js';
import { cabins as filmCabins } from '../scene/site-layout.js';
import { installFilmEnvironment } from '../scene/environment.js';
import { installAmbientFigures } from '../scene/ambient-figures.js';
import { installFilmCameras } from '../scene/cameras.js';
import { selectedProfile } from '../scene/render-profiles.js';
import { createPresentation } from '../scene/presentation.js';
import { accessRoadWeight, sampleRoute } from '../scene/downhill-route.js';
import { installSnowDetails } from '../scene/snow-details.js';
import { partitionVisibleSnow } from '../scene/snow-visibility.js';
import { createWinterGrade } from '../scene/winter-terrain.js';
import { installWinterFeatures } from '../scene/winter-features.js';
import { createSnowContactField } from '../scene/snow-contact-field.js';
import { installSnowContacts } from '../scene/snow-contacts.js';
import { installLandingAssist } from '../scene/landing-assist.js';
import { installObstacleContacts } from '../scene/obstacles.js';
import { installSnowVehicleGrounding } from '../scene/snow-vehicle-grounding.js';
import { alpineRockSteps, campRelief, mountainExposure, mountainRelief, northRidgeHeight, ridgeScarp, sculptAlpineRange, terrainNoise, valleyMassifHeight, valleyShoulderHeight } from '../scene/mountain-detail.js';
import { descentDrop, distantValleyRelief, freeSkiStart, gradeValleyOutlets, headlandRock, lakeSkiStart, lowerValleyRelief, lowerValleyRock, openFaceWeight, separateFacesRelief, snowCollisionBounds, terrainEndZ, terrainStartZ } from '../scene/high-relief.js';
import { erosionHeight, erosionSurface } from '../scene/terrain-erosion.js';
import { cutIcePassPortal, icePassFloorLift, icePassOverburden, lowerIcePass, nearIcePass } from '../scene/lower-landscape.js';
// main.ts
import {
  AmbientLight,
  BoxGeometry as BoxGeometry2,
  Color as Color3,
  DirectionalLight as DirectionalLight2,
  Mesh as Mesh4,
  MeshLambertMaterial as MeshLambertMaterial2,
  PerspectiveCamera as PerspectiveCamera2,
  Scene
} from "three";
import { createHumanoidWorld, parseCameraDocument } from "@worldkit/three";

import { installRiderAppearance } from '../scene/rider-appearance.js';
import { installMountMotion } from '../scene/mount-motion.js';

// ../../.toolkits/9fc5eb5ee6383f7945987c179483ec31f495f577910aeb223a4a2703f7431c2b/node_modules/.pnpm/three@0.185.1/node_modules/three/examples/jsm/loaders/GLTFLoader.js
import {
  AnimationClip as AnimationClip2,
  Bone,
  Box3,
  BufferAttribute as BufferAttribute2,
  BufferGeometry as BufferGeometry2,
  ClampToEdgeWrapping,
  Color,
  ColorManagement,
  DirectionalLight,
  DoubleSide,
  FileLoader,
  FrontSide,
  Group,
  ImageBitmapLoader,
  InstancedMesh,
  InterleavedBuffer as InterleavedBuffer2,
  InterleavedBufferAttribute as InterleavedBufferAttribute2,
  Interpolant,
  InterpolateDiscrete,
  InterpolateLinear,
  Line,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearMipmapNearestFilter,
  LinearSRGBColorSpace,
  Loader,
  LoaderUtils,
  Material,
  MathUtils as MathUtils2,
  Matrix4 as Matrix42,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  MirroredRepeatWrapping,
  NearestFilter,
  NearestMipmapLinearFilter,
  NearestMipmapNearestFilter,
  NumberKeyframeTrack,
  Object3D,
  OrthographicCamera,
  PerspectiveCamera,
  PointLight,
  Points,
  PointsMaterial,
  PropertyBinding,
  Quaternion as Quaternion3,
  QuaternionKeyframeTrack as QuaternionKeyframeTrack2,
  RepeatWrapping,
  Skeleton,
  SkinnedMesh,
  Sphere,
  SpotLight,
  Texture,
  TextureLoader,
  TriangleFanDrawMode as TriangleFanDrawMode2,
  TriangleStripDrawMode as TriangleStripDrawMode2,
  Vector2,
  Vector3 as Vector34,
  VectorKeyframeTrack as VectorKeyframeTrack2,
  SRGBColorSpace,
  InstancedBufferAttribute as InstancedBufferAttribute2
} from "three";

// ../../.toolkits/9fc5eb5ee6383f7945987c179483ec31f495f577910aeb223a4a2703f7431c2b/node_modules/.pnpm/three@0.185.1/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js
import {
  BufferAttribute,
  BufferGeometry,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  TriangleFanDrawMode,
  TriangleStripDrawMode,
  TrianglesDrawMode,
  Vector3 as Vector32
} from "three";
function toTrianglesDrawMode(geometry, drawMode) {
  if (drawMode === TrianglesDrawMode) {
    console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles.");
    return geometry;
  }
  if (drawMode === TriangleFanDrawMode || drawMode === TriangleStripDrawMode) {
    let index = geometry.getIndex();
    if (index === null) {
      const indices = [];
      const position = geometry.getAttribute("position");
      if (position !== void 0) {
        for (let i = 0; i < position.count; i++) {
          indices.push(i);
        }
        geometry.setIndex(indices);
        index = geometry.getIndex();
      } else {
        console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible.");
        return geometry;
      }
    }
    const numberOfTriangles = index.count - 2;
    const newIndices = [];
    if (drawMode === TriangleFanDrawMode) {
      for (let i = 1; i <= numberOfTriangles; i++) {
        newIndices.push(index.getX(0));
        newIndices.push(index.getX(i));
        newIndices.push(index.getX(i + 1));
      }
    } else {
      for (let i = 0; i < numberOfTriangles; i++) {
        if (i % 2 === 0) {
          newIndices.push(index.getX(i));
          newIndices.push(index.getX(i + 1));
          newIndices.push(index.getX(i + 2));
        } else {
          newIndices.push(index.getX(i + 2));
          newIndices.push(index.getX(i + 1));
          newIndices.push(index.getX(i));
        }
      }
    }
    if (newIndices.length / 3 !== numberOfTriangles) {
      console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");
    }
    const newGeometry = geometry.clone();
    newGeometry.setIndex(newIndices);
    newGeometry.clearGroups();
    return newGeometry;
  } else {
    console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:", drawMode);
    return geometry;
  }
}

// ../../.toolkits/9fc5eb5ee6383f7945987c179483ec31f495f577910aeb223a4a2703f7431c2b/node_modules/.pnpm/three@0.185.1/node_modules/three/examples/jsm/utils/SkeletonUtils.js
import {
  AnimationClip,
  AnimationMixer,
  Matrix4,
  Quaternion as Quaternion2,
  QuaternionKeyframeTrack,
  SkeletonHelper,
  Vector3 as Vector33,
  VectorKeyframeTrack
} from "three";
function clone(source) {
  const sourceLookup = /* @__PURE__ */ new Map();
  const cloneLookup = /* @__PURE__ */ new Map();
  const clone2 = source.clone();
  parallelTraverse(source, clone2, function(sourceNode, clonedNode) {
    sourceLookup.set(clonedNode, sourceNode);
    cloneLookup.set(sourceNode, clonedNode);
  });
  clone2.traverse(function(node) {
    if (!node.isSkinnedMesh) return;
    const clonedMesh = node;
    const sourceMesh = sourceLookup.get(node);
    const sourceBones = sourceMesh.skeleton.bones;
    clonedMesh.skeleton = sourceMesh.skeleton.clone();
    clonedMesh.bindMatrix.copy(sourceMesh.bindMatrix);
    clonedMesh.skeleton.bones = sourceBones.map(function(bone) {
      return cloneLookup.get(bone);
    });
    clonedMesh.bind(clonedMesh.skeleton, clonedMesh.bindMatrix);
  });
  return clone2;
}
function parallelTraverse(a, b, callback) {
  callback(a, b);
  for (let i = 0; i < a.children.length; i++) {
    parallelTraverse(a.children[i], b.children[i], callback);
  }
}

// ../../.toolkits/9fc5eb5ee6383f7945987c179483ec31f495f577910aeb223a4a2703f7431c2b/node_modules/.pnpm/three@0.185.1/node_modules/three/examples/jsm/loaders/GLTFLoader.js
var GLTFLoader = class extends Loader {
  /**
   * Constructs a new glTF loader.
   *
   * @param {LoadingManager} [manager] - The loading manager.
   */
  constructor(manager) {
    super(manager);
    this.dracoLoader = null;
    this.ktx2Loader = null;
    this.meshoptDecoder = null;
    this.pluginCallbacks = [];
    this.register(function(parser) {
      return new GLTFMaterialsClearcoatExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsDispersionExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFTextureBasisUExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFTextureWebPExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFTextureAVIFExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsSheenExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsTransmissionExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsVolumeExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsIorExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsEmissiveStrengthExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsSpecularExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsIridescenceExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsAnisotropyExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsBumpExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFLightsExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMeshoptCompression(parser, EXTENSIONS.EXT_MESHOPT_COMPRESSION);
    });
    this.register(function(parser) {
      return new GLTFMeshoptCompression(parser, EXTENSIONS.KHR_MESHOPT_COMPRESSION);
    });
    this.register(function(parser) {
      return new GLTFMeshGpuInstancing(parser);
    });
  }
  /**
   * Starts loading from the given URL and passes the loaded glTF asset
   * to the `onLoad()` callback.
   *
   * @param {string} url - The path/URL of the file to be loaded. This can also be a data URI.
   * @param {function(GLTFLoader~LoadObject)} onLoad - Executed when the loading process has been finished.
   * @param {onProgressCallback} onProgress - Executed while the loading is in progress.
   * @param {onErrorCallback} onError - Executed when errors occur.
   */
  load(url, onLoad, onProgress, onError) {
    const scope = this;
    let resourcePath;
    if (this.resourcePath !== "") {
      resourcePath = this.resourcePath;
    } else if (this.path !== "") {
      const relativeUrl = LoaderUtils.extractUrlBase(url);
      resourcePath = LoaderUtils.resolveURL(relativeUrl, this.path);
    } else {
      resourcePath = LoaderUtils.extractUrlBase(url);
    }
    this.manager.itemStart(url);
    const _onError = function(e) {
      if (onError) {
        onError(e);
      } else {
        console.error(e);
      }
      scope.manager.itemError(url);
      scope.manager.itemEnd(url);
    };
    const loader = new FileLoader(this.manager);
    loader.setPath(this.path);
    loader.setResponseType("arraybuffer");
    loader.setRequestHeader(this.requestHeader);
    loader.setWithCredentials(this.withCredentials);
    loader.load(url, function(data) {
      try {
        scope.parse(data, resourcePath, function(gltf) {
          onLoad(gltf);
          scope.manager.itemEnd(url);
        }, _onError);
      } catch (e) {
        _onError(e);
      }
    }, onProgress, _onError);
  }
  /**
   * Sets the given Draco loader to this loader. Required for decoding assets
   * compressed with the `KHR_draco_mesh_compression` extension.
   *
   * @param {DRACOLoader} dracoLoader - The Draco loader to set.
   * @return {GLTFLoader} A reference to this loader.
   */
  setDRACOLoader(dracoLoader) {
    this.dracoLoader = dracoLoader;
    return this;
  }
  /**
   * Sets the given KTX2 loader to this loader. Required for loading KTX2
   * compressed textures.
   *
   * @param {KTX2Loader} ktx2Loader - The KTX2 loader to set.
   * @return {GLTFLoader} A reference to this loader.
   */
  setKTX2Loader(ktx2Loader) {
    this.ktx2Loader = ktx2Loader;
    return this;
  }
  /**
   * Sets the given meshopt decoder. Required for decoding assets
   * compressed with the `EXT_meshopt_compression` extension.
   *
   * @param {Object} meshoptDecoder - The meshopt decoder to set.
   * @return {GLTFLoader} A reference to this loader.
   */
  setMeshoptDecoder(meshoptDecoder) {
    this.meshoptDecoder = meshoptDecoder;
    return this;
  }
  /**
   * Registers a plugin callback. This API is internally used to implement the various
   * glTF extensions but can also used by third-party code to add additional logic
   * to the loader.
   *
   * @param {function(parser:GLTFParser)} callback - The callback function to register.
   * @return {GLTFLoader} A reference to this loader.
   */
  register(callback) {
    if (this.pluginCallbacks.indexOf(callback) === -1) {
      this.pluginCallbacks.push(callback);
    }
    return this;
  }
  /**
   * Unregisters a plugin callback.
   *
   * @param {Function} callback - The callback function to unregister.
   * @return {GLTFLoader} A reference to this loader.
   */
  unregister(callback) {
    if (this.pluginCallbacks.indexOf(callback) !== -1) {
      this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(callback), 1);
    }
    return this;
  }
  /**
   * Parses the given glTF data and returns the resulting group.
   *
   * @param {string|ArrayBuffer} data - The raw glTF data.
   * @param {string} path - The URL base path.
   * @param {function(GLTFLoader~LoadObject)} onLoad - Executed when the loading process has been finished.
   * @param {onErrorCallback} onError - Executed when errors occur.
   */
  parse(data, path2, onLoad, onError) {
    let json;
    const extensions = {};
    const plugins = {};
    const textDecoder = new TextDecoder();
    if (typeof data === "string") {
      json = JSON.parse(data);
    } else if (data instanceof ArrayBuffer) {
      const magic = textDecoder.decode(new Uint8Array(data, 0, 4));
      if (magic === BINARY_EXTENSION_HEADER_MAGIC) {
        try {
          extensions[EXTENSIONS.KHR_BINARY_GLTF] = new GLTFBinaryExtension(data);
        } catch (error) {
          if (onError) onError(error);
          return;
        }
        json = JSON.parse(extensions[EXTENSIONS.KHR_BINARY_GLTF].content);
      } else {
        json = JSON.parse(textDecoder.decode(data));
      }
    } else {
      json = data;
    }
    if (json.asset === void 0 || json.asset.version[0] < 2) {
      if (onError) onError(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));
      return;
    }
    const parser = new GLTFParser(json, {
      path: path2 || this.resourcePath || "",
      crossOrigin: this.crossOrigin,
      requestHeader: this.requestHeader,
      manager: this.manager,
      ktx2Loader: this.ktx2Loader,
      meshoptDecoder: this.meshoptDecoder
    });
    parser.fileLoader.setRequestHeader(this.requestHeader);
    for (let i = 0; i < this.pluginCallbacks.length; i++) {
      const plugin = this.pluginCallbacks[i](parser);
      if (!plugin.name) console.error("THREE.GLTFLoader: Invalid plugin found: missing name");
      plugins[plugin.name] = plugin;
      extensions[plugin.name] = true;
    }
    if (json.extensionsUsed) {
      for (let i = 0; i < json.extensionsUsed.length; ++i) {
        const extensionName = json.extensionsUsed[i];
        const extensionsRequired = json.extensionsRequired || [];
        switch (extensionName) {
          case EXTENSIONS.KHR_MATERIALS_UNLIT:
            extensions[extensionName] = new GLTFMaterialsUnlitExtension();
            break;
          case EXTENSIONS.KHR_DRACO_MESH_COMPRESSION:
            extensions[extensionName] = new GLTFDracoMeshCompressionExtension(json, this.dracoLoader);
            break;
          case EXTENSIONS.KHR_TEXTURE_TRANSFORM:
            extensions[extensionName] = new GLTFTextureTransformExtension();
            break;
          case EXTENSIONS.KHR_MESH_QUANTIZATION:
            extensions[extensionName] = new GLTFMeshQuantizationExtension();
            break;
          default:
            if (extensionsRequired.indexOf(extensionName) >= 0 && plugins[extensionName] === void 0) {
              console.warn('THREE.GLTFLoader: Unknown extension "' + extensionName + '".');
            }
        }
      }
    }
    parser.setExtensions(extensions);
    parser.setPlugins(plugins);
    parser.parse(onLoad, onError);
  }
  /**
   * Async version of {@link GLTFLoader#parse}.
   *
   * @async
   * @param {string|ArrayBuffer} data - The raw glTF data.
   * @param {string} path - The URL base path.
   * @return {Promise<GLTFLoader~LoadObject>} A Promise that resolves with the loaded glTF when the parsing has been finished.
   */
  parseAsync(data, path2) {
    const scope = this;
    return new Promise(function(resolve, reject) {
      scope.parse(data, path2, resolve, reject);
    });
  }
};
function GLTFRegistry() {
  let objects = {};
  return {
    get: function(key) {
      return objects[key];
    },
    add: function(key, object) {
      objects[key] = object;
    },
    remove: function(key) {
      delete objects[key];
    },
    removeAll: function() {
      objects = {};
    }
  };
}
function getMaterialExtension(parser, materialIndex, extensionName) {
  const materialDef = parser.json.materials[materialIndex];
  if (materialDef.extensions && materialDef.extensions[extensionName]) {
    return materialDef.extensions[extensionName];
  }
  return null;
}
var EXTENSIONS = {
  KHR_BINARY_GLTF: "KHR_binary_glTF",
  KHR_DRACO_MESH_COMPRESSION: "KHR_draco_mesh_compression",
  KHR_LIGHTS_PUNCTUAL: "KHR_lights_punctual",
  KHR_MATERIALS_CLEARCOAT: "KHR_materials_clearcoat",
  KHR_MATERIALS_DISPERSION: "KHR_materials_dispersion",
  KHR_MATERIALS_IOR: "KHR_materials_ior",
  KHR_MATERIALS_SHEEN: "KHR_materials_sheen",
  KHR_MATERIALS_SPECULAR: "KHR_materials_specular",
  KHR_MATERIALS_TRANSMISSION: "KHR_materials_transmission",
  KHR_MATERIALS_IRIDESCENCE: "KHR_materials_iridescence",
  KHR_MATERIALS_ANISOTROPY: "KHR_materials_anisotropy",
  KHR_MATERIALS_UNLIT: "KHR_materials_unlit",
  KHR_MATERIALS_VOLUME: "KHR_materials_volume",
  KHR_TEXTURE_BASISU: "KHR_texture_basisu",
  KHR_TEXTURE_TRANSFORM: "KHR_texture_transform",
  KHR_MESH_QUANTIZATION: "KHR_mesh_quantization",
  KHR_MATERIALS_EMISSIVE_STRENGTH: "KHR_materials_emissive_strength",
  EXT_MATERIALS_BUMP: "EXT_materials_bump",
  EXT_TEXTURE_WEBP: "EXT_texture_webp",
  EXT_TEXTURE_AVIF: "EXT_texture_avif",
  EXT_MESHOPT_COMPRESSION: "EXT_meshopt_compression",
  KHR_MESHOPT_COMPRESSION: "KHR_meshopt_compression",
  EXT_MESH_GPU_INSTANCING: "EXT_mesh_gpu_instancing"
};
var GLTFLightsExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_LIGHTS_PUNCTUAL;
    this.cache = { refs: {}, uses: {} };
  }
  _markDefs() {
    const parser = this.parser;
    const nodeDefs = this.parser.json.nodes || [];
    for (let nodeIndex = 0, nodeLength = nodeDefs.length; nodeIndex < nodeLength; nodeIndex++) {
      const nodeDef = nodeDefs[nodeIndex];
      if (nodeDef.extensions && nodeDef.extensions[this.name] && nodeDef.extensions[this.name].light !== void 0) {
        parser._addNodeRef(this.cache, nodeDef.extensions[this.name].light);
      }
    }
  }
  _loadLight(lightIndex) {
    const parser = this.parser;
    const cacheKey = "light:" + lightIndex;
    let dependency = parser.cache.get(cacheKey);
    if (dependency) return dependency;
    const json = parser.json;
    const extensions = json.extensions && json.extensions[this.name] || {};
    const lightDefs = extensions.lights || [];
    const lightDef = lightDefs[lightIndex];
    let lightNode;
    const color = new Color(16777215);
    if (lightDef.color !== void 0) color.setRGB(lightDef.color[0], lightDef.color[1], lightDef.color[2], LinearSRGBColorSpace);
    const range = lightDef.range !== void 0 ? lightDef.range : 0;
    switch (lightDef.type) {
      case "directional":
        lightNode = new DirectionalLight(color);
        lightNode.target.position.set(0, 0, -1);
        lightNode.add(lightNode.target);
        break;
      case "point":
        lightNode = new PointLight(color);
        lightNode.distance = range;
        break;
      case "spot":
        lightNode = new SpotLight(color);
        lightNode.distance = range;
        lightDef.spot = lightDef.spot || {};
        lightDef.spot.innerConeAngle = lightDef.spot.innerConeAngle !== void 0 ? lightDef.spot.innerConeAngle : 0;
        lightDef.spot.outerConeAngle = lightDef.spot.outerConeAngle !== void 0 ? lightDef.spot.outerConeAngle : Math.PI / 4;
        lightNode.angle = lightDef.spot.outerConeAngle;
        lightNode.penumbra = 1 - lightDef.spot.innerConeAngle / lightDef.spot.outerConeAngle;
        lightNode.target.position.set(0, 0, -1);
        lightNode.add(lightNode.target);
        break;
      default:
        throw new Error("THREE.GLTFLoader: Unexpected light type: " + lightDef.type);
    }
    lightNode.position.set(0, 0, 0);
    assignExtrasToUserData(lightNode, lightDef);
    if (lightDef.intensity !== void 0) lightNode.intensity = lightDef.intensity;
    lightNode.name = parser.createUniqueName(lightDef.name || "light_" + lightIndex);
    dependency = Promise.resolve(lightNode);
    parser.cache.add(cacheKey, dependency);
    return dependency;
  }
  getDependency(type, index) {
    if (type !== "light") return;
    return this._loadLight(index);
  }
  createNodeAttachment(nodeIndex) {
    const self2 = this;
    const parser = this.parser;
    const json = parser.json;
    const nodeDef = json.nodes[nodeIndex];
    const lightDef = nodeDef.extensions && nodeDef.extensions[this.name] || {};
    const lightIndex = lightDef.light;
    if (lightIndex === void 0) return null;
    return this._loadLight(lightIndex).then(function(light) {
      return parser._getNodeRef(self2.cache, lightIndex, light);
    });
  }
};
var GLTFMaterialsUnlitExtension = class {
  constructor() {
    this.name = EXTENSIONS.KHR_MATERIALS_UNLIT;
  }
  getMaterialType() {
    return MeshBasicMaterial;
  }
  extendParams(materialParams, materialDef, parser) {
    const pending = [];
    materialParams.color = new Color(1, 1, 1);
    materialParams.opacity = 1;
    const metallicRoughness = materialDef.pbrMetallicRoughness;
    if (metallicRoughness) {
      if (Array.isArray(metallicRoughness.baseColorFactor)) {
        const array = metallicRoughness.baseColorFactor;
        materialParams.color.setRGB(array[0], array[1], array[2], LinearSRGBColorSpace);
        materialParams.opacity = array[3];
      }
      if (metallicRoughness.baseColorTexture !== void 0) {
        pending.push(parser.assignTexture(materialParams, "map", metallicRoughness.baseColorTexture, SRGBColorSpace));
      }
    }
    return Promise.all(pending);
  }
};
var GLTFMaterialsEmissiveStrengthExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_EMISSIVE_STRENGTH;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    if (extension === null) return Promise.resolve();
    if (extension.emissiveStrength !== void 0) {
      materialParams.emissiveIntensity = extension.emissiveStrength;
    }
    return Promise.resolve();
  }
};
var GLTFMaterialsClearcoatExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_CLEARCOAT;
  }
  getMaterialType(materialIndex) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    return extension !== null ? MeshPhysicalMaterial : null;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    if (extension === null) return Promise.resolve();
    const pending = [];
    if (extension.clearcoatFactor !== void 0) {
      materialParams.clearcoat = extension.clearcoatFactor;
    }
    if (extension.clearcoatTexture !== void 0) {
      pending.push(this.parser.assignTexture(materialParams, "clearcoatMap", extension.clearcoatTexture));
    }
    if (extension.clearcoatRoughnessFactor !== void 0) {
      materialParams.clearcoatRoughness = extension.clearcoatRoughnessFactor;
    }
    if (extension.clearcoatRoughnessTexture !== void 0) {
      pending.push(this.parser.assignTexture(materialParams, "clearcoatRoughnessMap", extension.clearcoatRoughnessTexture));
    }
    if (extension.clearcoatNormalTexture !== void 0) {
      pending.push(this.parser.assignTexture(materialParams, "clearcoatNormalMap", extension.clearcoatNormalTexture));
      if (extension.clearcoatNormalTexture.scale !== void 0) {
        const scale = extension.clearcoatNormalTexture.scale;
        materialParams.clearcoatNormalScale = new Vector2(scale, scale);
      }
    }
    return Promise.all(pending);
  }
};
var GLTFMaterialsDispersionExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_DISPERSION;
  }
  getMaterialType(materialIndex) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    return extension !== null ? MeshPhysicalMaterial : null;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    if (extension === null) return Promise.resolve();
    materialParams.dispersion = extension.dispersion !== void 0 ? extension.dispersion : 0;
    return Promise.resolve();
  }
};
var GLTFMaterialsIridescenceExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_IRIDESCENCE;
  }
  getMaterialType(materialIndex) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    return extension !== null ? MeshPhysicalMaterial : null;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    if (extension === null) return Promise.resolve();
    const pending = [];
    if (extension.iridescenceFactor !== void 0) {
      materialParams.iridescence = extension.iridescenceFactor;
    }
    if (extension.iridescenceTexture !== void 0) {
      pending.push(this.parser.assignTexture(materialParams, "iridescenceMap", extension.iridescenceTexture));
    }
    if (extension.iridescenceIor !== void 0) {
      materialParams.iridescenceIOR = extension.iridescenceIor;
    }
    if (materialParams.iridescenceThicknessRange === void 0) {
      materialParams.iridescenceThicknessRange = [100, 400];
    }
    if (extension.iridescenceThicknessMinimum !== void 0) {
      materialParams.iridescenceThicknessRange[0] = extension.iridescenceThicknessMinimum;
    }
    if (extension.iridescenceThicknessMaximum !== void 0) {
      materialParams.iridescenceThicknessRange[1] = extension.iridescenceThicknessMaximum;
    }
    if (extension.iridescenceThicknessTexture !== void 0) {
      pending.push(this.parser.assignTexture(materialParams, "iridescenceThicknessMap", extension.iridescenceThicknessTexture));
    }
    return Promise.all(pending);
  }
};
var GLTFMaterialsSheenExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_SHEEN;
  }
  getMaterialType(materialIndex) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    return extension !== null ? MeshPhysicalMaterial : null;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    if (extension === null) return Promise.resolve();
    const pending = [];
    materialParams.sheenColor = new Color(0, 0, 0);
    materialParams.sheenRoughness = 0;
    materialParams.sheen = 1;
    if (extension.sheenColorFactor !== void 0) {
      const colorFactor = extension.sheenColorFactor;
      materialParams.sheenColor.setRGB(colorFactor[0], colorFactor[1], colorFactor[2], LinearSRGBColorSpace);
    }
    if (extension.sheenRoughnessFactor !== void 0) {
      materialParams.sheenRoughness = extension.sheenRoughnessFactor;
    }
    if (extension.sheenColorTexture !== void 0) {
      pending.push(this.parser.assignTexture(materialParams, "sheenColorMap", extension.sheenColorTexture, SRGBColorSpace));
    }
    if (extension.sheenRoughnessTexture !== void 0) {
      pending.push(this.parser.assignTexture(materialParams, "sheenRoughnessMap", extension.sheenRoughnessTexture));
    }
    return Promise.all(pending);
  }
};
var GLTFMaterialsTransmissionExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_TRANSMISSION;
  }
  getMaterialType(materialIndex) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    return extension !== null ? MeshPhysicalMaterial : null;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    if (extension === null) return Promise.resolve();
    const pending = [];
    if (extension.transmissionFactor !== void 0) {
      materialParams.transmission = extension.transmissionFactor;
    }
    if (extension.transmissionTexture !== void 0) {
      pending.push(this.parser.assignTexture(materialParams, "transmissionMap", extension.transmissionTexture));
    }
    return Promise.all(pending);
  }
};
var GLTFMaterialsVolumeExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_VOLUME;
  }
  getMaterialType(materialIndex) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    return extension !== null ? MeshPhysicalMaterial : null;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    if (extension === null) return Promise.resolve();
    const pending = [];
    materialParams.thickness = extension.thicknessFactor !== void 0 ? extension.thicknessFactor : 0;
    if (extension.thicknessTexture !== void 0) {
      pending.push(this.parser.assignTexture(materialParams, "thicknessMap", extension.thicknessTexture));
    }
    materialParams.attenuationDistance = extension.attenuationDistance || Infinity;
    const colorArray = extension.attenuationColor || [1, 1, 1];
    materialParams.attenuationColor = new Color().setRGB(colorArray[0], colorArray[1], colorArray[2], LinearSRGBColorSpace);
    return Promise.all(pending);
  }
};
var GLTFMaterialsIorExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_IOR;
  }
  getMaterialType(materialIndex) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    return extension !== null ? MeshPhysicalMaterial : null;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    if (extension === null) return Promise.resolve();
    materialParams.ior = extension.ior !== void 0 ? extension.ior : 1.5;
    if (materialParams.ior === 0) materialParams.ior = 1e3;
    return Promise.resolve();
  }
};
var GLTFMaterialsSpecularExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_SPECULAR;
  }
  getMaterialType(materialIndex) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    return extension !== null ? MeshPhysicalMaterial : null;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    if (extension === null) return Promise.resolve();
    const pending = [];
    materialParams.specularIntensity = extension.specularFactor !== void 0 ? extension.specularFactor : 1;
    if (extension.specularTexture !== void 0) {
      pending.push(this.parser.assignTexture(materialParams, "specularIntensityMap", extension.specularTexture));
    }
    const colorArray = extension.specularColorFactor || [1, 1, 1];
    materialParams.specularColor = new Color().setRGB(colorArray[0], colorArray[1], colorArray[2], LinearSRGBColorSpace);
    if (extension.specularColorTexture !== void 0) {
      pending.push(this.parser.assignTexture(materialParams, "specularColorMap", extension.specularColorTexture, SRGBColorSpace));
    }
    return Promise.all(pending);
  }
};
var GLTFMaterialsBumpExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.EXT_MATERIALS_BUMP;
  }
  getMaterialType(materialIndex) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    return extension !== null ? MeshPhysicalMaterial : null;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    if (extension === null) return Promise.resolve();
    const pending = [];
    materialParams.bumpScale = extension.bumpFactor !== void 0 ? extension.bumpFactor : 1;
    if (extension.bumpTexture !== void 0) {
      pending.push(this.parser.assignTexture(materialParams, "bumpMap", extension.bumpTexture));
    }
    return Promise.all(pending);
  }
};
var GLTFMaterialsAnisotropyExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_ANISOTROPY;
  }
  getMaterialType(materialIndex) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    return extension !== null ? MeshPhysicalMaterial : null;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const extension = getMaterialExtension(this.parser, materialIndex, this.name);
    if (extension === null) return Promise.resolve();
    const pending = [];
    if (extension.anisotropyStrength !== void 0) {
      materialParams.anisotropy = extension.anisotropyStrength;
    }
    if (extension.anisotropyRotation !== void 0) {
      materialParams.anisotropyRotation = extension.anisotropyRotation;
    }
    if (extension.anisotropyTexture !== void 0) {
      pending.push(this.parser.assignTexture(materialParams, "anisotropyMap", extension.anisotropyTexture));
    }
    return Promise.all(pending);
  }
};
var GLTFTextureBasisUExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_TEXTURE_BASISU;
  }
  loadTexture(textureIndex) {
    const parser = this.parser;
    const json = parser.json;
    const textureDef = json.textures[textureIndex];
    if (!textureDef.extensions || !textureDef.extensions[this.name]) {
      return null;
    }
    const extension = textureDef.extensions[this.name];
    const loader = parser.options.ktx2Loader;
    if (!loader) {
      if (json.extensionsRequired && json.extensionsRequired.indexOf(this.name) >= 0) {
        throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");
      } else {
        return null;
      }
    }
    return parser.loadTextureImage(textureIndex, extension.source, loader);
  }
};
var GLTFTextureWebPExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.EXT_TEXTURE_WEBP;
  }
  loadTexture(textureIndex) {
    const name = this.name;
    const parser = this.parser;
    const json = parser.json;
    const textureDef = json.textures[textureIndex];
    if (!textureDef.extensions || !textureDef.extensions[name]) {
      return null;
    }
    const extension = textureDef.extensions[name];
    const source = json.images[extension.source];
    let loader = parser.textureLoader;
    if (source.uri) {
      const handler = parser.options.manager.getHandler(source.uri);
      if (handler !== null) loader = handler;
    }
    return parser.loadTextureImage(textureIndex, extension.source, loader);
  }
};
var GLTFTextureAVIFExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.EXT_TEXTURE_AVIF;
  }
  loadTexture(textureIndex) {
    const name = this.name;
    const parser = this.parser;
    const json = parser.json;
    const textureDef = json.textures[textureIndex];
    if (!textureDef.extensions || !textureDef.extensions[name]) {
      return null;
    }
    const extension = textureDef.extensions[name];
    const source = json.images[extension.source];
    let loader = parser.textureLoader;
    if (source.uri) {
      const handler = parser.options.manager.getHandler(source.uri);
      if (handler !== null) loader = handler;
    }
    return parser.loadTextureImage(textureIndex, extension.source, loader);
  }
};
var GLTFMeshoptCompression = class {
  constructor(parser, name) {
    this.name = name;
    this.parser = parser;
  }
  loadBufferView(index) {
    const json = this.parser.json;
    const bufferView = json.bufferViews[index];
    if (bufferView.extensions && bufferView.extensions[this.name]) {
      const extensionDef = bufferView.extensions[this.name];
      const buffer = this.parser.getDependency("buffer", extensionDef.buffer);
      const decoder = this.parser.options.meshoptDecoder;
      if (!decoder || !decoder.supported) {
        if (json.extensionsRequired && json.extensionsRequired.indexOf(this.name) >= 0) {
          throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");
        } else {
          return null;
        }
      }
      return buffer.then(function(res) {
        const byteOffset = extensionDef.byteOffset || 0;
        const byteLength = extensionDef.byteLength || 0;
        const count = extensionDef.count;
        const stride = extensionDef.byteStride;
        const source = new Uint8Array(res, byteOffset, byteLength);
        if (decoder.decodeGltfBufferAsync) {
          return decoder.decodeGltfBufferAsync(count, stride, source, extensionDef.mode, extensionDef.filter).then(function(res2) {
            return res2.buffer;
          });
        } else {
          return decoder.ready.then(function() {
            const result = new ArrayBuffer(count * stride);
            decoder.decodeGltfBuffer(new Uint8Array(result), count, stride, source, extensionDef.mode, extensionDef.filter);
            return result;
          });
        }
      });
    } else {
      return null;
    }
  }
};
var GLTFMeshGpuInstancing = class {
  constructor(parser) {
    this.name = EXTENSIONS.EXT_MESH_GPU_INSTANCING;
    this.parser = parser;
  }
  createNodeMesh(nodeIndex) {
    const json = this.parser.json;
    const nodeDef = json.nodes[nodeIndex];
    if (!nodeDef.extensions || !nodeDef.extensions[this.name] || nodeDef.mesh === void 0) {
      return null;
    }
    const meshDef = json.meshes[nodeDef.mesh];
    for (const primitive of meshDef.primitives) {
      if (primitive.mode !== WEBGL_CONSTANTS.TRIANGLES && primitive.mode !== WEBGL_CONSTANTS.TRIANGLE_STRIP && primitive.mode !== WEBGL_CONSTANTS.TRIANGLE_FAN && primitive.mode !== void 0) {
        return null;
      }
    }
    const extensionDef = nodeDef.extensions[this.name];
    const attributesDef = extensionDef.attributes;
    const pending = [];
    const attributes = {};
    for (const key in attributesDef) {
      pending.push(this.parser.getDependency("accessor", attributesDef[key]).then((accessor) => {
        attributes[key] = accessor;
        return attributes[key];
      }));
    }
    if (pending.length < 1) {
      return null;
    }
    pending.push(this.parser.createNodeMesh(nodeIndex));
    return Promise.all(pending).then((results) => {
      const nodeObject = results.pop();
      const meshes = nodeObject.isGroup ? nodeObject.children : [nodeObject];
      const count = results[0].count;
      const instancedMeshes = [];
      for (const mesh of meshes) {
        const m = new Matrix42();
        const p = new Vector34();
        const q = new Quaternion3();
        const s = new Vector34(1, 1, 1);
        const instancedMesh = new InstancedMesh(mesh.geometry, mesh.material, count);
        for (let i = 0; i < count; i++) {
          if (attributes.TRANSLATION) {
            p.fromBufferAttribute(attributes.TRANSLATION, i);
          }
          if (attributes.ROTATION) {
            q.fromBufferAttribute(attributes.ROTATION, i);
          }
          if (attributes.SCALE) {
            s.fromBufferAttribute(attributes.SCALE, i);
          }
          instancedMesh.setMatrixAt(i, m.compose(p, q, s));
        }
        for (const attributeName in attributes) {
          if (attributeName === "_COLOR_0") {
            const attr = attributes[attributeName];
            instancedMesh.instanceColor = new InstancedBufferAttribute2(attr.array, attr.itemSize, attr.normalized);
          } else if (attributeName !== "TRANSLATION" && attributeName !== "ROTATION" && attributeName !== "SCALE") {
            mesh.geometry.setAttribute(attributeName, attributes[attributeName]);
          }
        }
        Object3D.prototype.copy.call(instancedMesh, mesh);
        this.parser.assignFinalMaterial(instancedMesh);
        instancedMeshes.push(instancedMesh);
      }
      if (nodeObject.isGroup) {
        nodeObject.clear();
        nodeObject.add(...instancedMeshes);
        return nodeObject;
      }
      return instancedMeshes[0];
    });
  }
};
var BINARY_EXTENSION_HEADER_MAGIC = "glTF";
var BINARY_EXTENSION_HEADER_LENGTH = 12;
var BINARY_EXTENSION_CHUNK_TYPES = { JSON: 1313821514, BIN: 5130562 };
var GLTFBinaryExtension = class {
  constructor(data) {
    this.name = EXTENSIONS.KHR_BINARY_GLTF;
    this.content = null;
    this.body = null;
    const headerView = new DataView(data, 0, BINARY_EXTENSION_HEADER_LENGTH);
    const textDecoder = new TextDecoder();
    this.header = {
      magic: textDecoder.decode(new Uint8Array(data.slice(0, 4))),
      version: headerView.getUint32(4, true),
      length: headerView.getUint32(8, true)
    };
    if (this.header.magic !== BINARY_EXTENSION_HEADER_MAGIC) {
      throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");
    } else if (this.header.version < 2) {
      throw new Error("THREE.GLTFLoader: Legacy binary file detected.");
    }
    const chunkContentsLength = this.header.length - BINARY_EXTENSION_HEADER_LENGTH;
    const chunkView = new DataView(data, BINARY_EXTENSION_HEADER_LENGTH);
    let chunkIndex = 0;
    while (chunkIndex < chunkContentsLength) {
      const chunkLength = chunkView.getUint32(chunkIndex, true);
      chunkIndex += 4;
      const chunkType = chunkView.getUint32(chunkIndex, true);
      chunkIndex += 4;
      if (chunkType === BINARY_EXTENSION_CHUNK_TYPES.JSON) {
        const contentArray = new Uint8Array(data, BINARY_EXTENSION_HEADER_LENGTH + chunkIndex, chunkLength);
        this.content = textDecoder.decode(contentArray);
      } else if (chunkType === BINARY_EXTENSION_CHUNK_TYPES.BIN) {
        const byteOffset = BINARY_EXTENSION_HEADER_LENGTH + chunkIndex;
        this.body = data.slice(byteOffset, byteOffset + chunkLength);
      }
      chunkIndex += chunkLength;
    }
    if (this.content === null) {
      throw new Error("THREE.GLTFLoader: JSON content not found.");
    }
  }
};
var GLTFDracoMeshCompressionExtension = class {
  constructor(json, dracoLoader) {
    if (!dracoLoader) {
      throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");
    }
    this.name = EXTENSIONS.KHR_DRACO_MESH_COMPRESSION;
    this.json = json;
    this.dracoLoader = dracoLoader;
    this.dracoLoader.preload();
  }
  decodePrimitive(primitive, parser) {
    const json = this.json;
    const dracoLoader = this.dracoLoader;
    const bufferViewIndex = primitive.extensions[this.name].bufferView;
    const gltfAttributeMap = primitive.extensions[this.name].attributes;
    const threeAttributeMap = {};
    const attributeNormalizedMap = {};
    const attributeTypeMap = {};
    for (const attributeName in gltfAttributeMap) {
      const threeAttributeName = ATTRIBUTES[attributeName] || attributeName.toLowerCase();
      threeAttributeMap[threeAttributeName] = gltfAttributeMap[attributeName];
    }
    for (const attributeName in primitive.attributes) {
      const threeAttributeName = ATTRIBUTES[attributeName] || attributeName.toLowerCase();
      if (gltfAttributeMap[attributeName] !== void 0) {
        const accessorDef = json.accessors[primitive.attributes[attributeName]];
        const componentType = WEBGL_COMPONENT_TYPES[accessorDef.componentType];
        attributeTypeMap[threeAttributeName] = componentType.name;
        attributeNormalizedMap[threeAttributeName] = accessorDef.normalized === true;
      }
    }
    return parser.getDependency("bufferView", bufferViewIndex).then(function(bufferView) {
      return new Promise(function(resolve, reject) {
        dracoLoader.decodeDracoFile(bufferView, function(geometry) {
          for (const attributeName in geometry.attributes) {
            const attribute = geometry.attributes[attributeName];
            const normalized = attributeNormalizedMap[attributeName];
            if (normalized !== void 0) attribute.normalized = normalized;
          }
          resolve(geometry);
        }, threeAttributeMap, attributeTypeMap, LinearSRGBColorSpace, reject);
      });
    });
  }
};
var GLTFTextureTransformExtension = class {
  constructor() {
    this.name = EXTENSIONS.KHR_TEXTURE_TRANSFORM;
  }
  extendTexture(texture, transform) {
    if ((transform.texCoord === void 0 || transform.texCoord === texture.channel) && transform.offset === void 0 && transform.rotation === void 0 && transform.scale === void 0) {
      return texture;
    }
    texture = texture.clone();
    if (transform.texCoord !== void 0) {
      texture.channel = transform.texCoord;
    }
    if (transform.offset !== void 0) {
      texture.offset.fromArray(transform.offset);
    }
    if (transform.rotation !== void 0) {
      texture.rotation = transform.rotation;
    }
    if (transform.scale !== void 0) {
      texture.repeat.fromArray(transform.scale);
    }
    texture.needsUpdate = true;
    return texture;
  }
};
var GLTFMeshQuantizationExtension = class {
  constructor() {
    this.name = EXTENSIONS.KHR_MESH_QUANTIZATION;
  }
};
var GLTFCubicSplineInterpolant = class extends Interpolant {
  constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
    super(parameterPositions, sampleValues, sampleSize, resultBuffer);
  }
  copySampleValue_(index) {
    const result = this.resultBuffer, values = this.sampleValues, valueSize = this.valueSize, offset = index * valueSize * 3 + valueSize;
    for (let i = 0; i !== valueSize; i++) {
      result[i] = values[offset + i];
    }
    return result;
  }
  interpolate_(i1, t0, t, t1) {
    const result = this.resultBuffer;
    const values = this.sampleValues;
    const stride = this.valueSize;
    const stride2 = stride * 2;
    const stride3 = stride * 3;
    const td = t1 - t0;
    const p = (t - t0) / td;
    const pp = p * p;
    const ppp = pp * p;
    const offset1 = i1 * stride3;
    const offset0 = offset1 - stride3;
    const s2 = -2 * ppp + 3 * pp;
    const s3 = ppp - pp;
    const s0 = 1 - s2;
    const s1 = s3 - pp + p;
    for (let i = 0; i !== stride; i++) {
      const p0 = values[offset0 + i + stride];
      const m0 = values[offset0 + i + stride2] * td;
      const p1 = values[offset1 + i + stride];
      const m1 = values[offset1 + i] * td;
      result[i] = s0 * p0 + s1 * m0 + s2 * p1 + s3 * m1;
    }
    return result;
  }
};
var _quaternion = new Quaternion3();
var GLTFCubicSplineQuaternionInterpolant = class extends GLTFCubicSplineInterpolant {
  interpolate_(i1, t0, t, t1) {
    const result = super.interpolate_(i1, t0, t, t1);
    _quaternion.fromArray(result).normalize().toArray(result);
    return result;
  }
};
var WEBGL_CONSTANTS = {
  FLOAT: 5126,
  //FLOAT_MAT2: 35674,
  FLOAT_MAT3: 35675,
  FLOAT_MAT4: 35676,
  FLOAT_VEC2: 35664,
  FLOAT_VEC3: 35665,
  FLOAT_VEC4: 35666,
  LINEAR: 9729,
  REPEAT: 10497,
  SAMPLER_2D: 35678,
  POINTS: 0,
  LINES: 1,
  LINE_LOOP: 2,
  LINE_STRIP: 3,
  TRIANGLES: 4,
  TRIANGLE_STRIP: 5,
  TRIANGLE_FAN: 6,
  UNSIGNED_BYTE: 5121,
  UNSIGNED_SHORT: 5123
};
var WEBGL_COMPONENT_TYPES = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array
};
var WEBGL_FILTERS = {
  9728: NearestFilter,
  9729: LinearFilter,
  9984: NearestMipmapNearestFilter,
  9985: LinearMipmapNearestFilter,
  9986: NearestMipmapLinearFilter,
  9987: LinearMipmapLinearFilter
};
var WEBGL_WRAPPINGS = {
  33071: ClampToEdgeWrapping,
  33648: MirroredRepeatWrapping,
  10497: RepeatWrapping
};
var WEBGL_TYPE_SIZES = {
  "SCALAR": 1,
  "VEC2": 2,
  "VEC3": 3,
  "VEC4": 4,
  "MAT2": 4,
  "MAT3": 9,
  "MAT4": 16
};
var ATTRIBUTES = {
  POSITION: "position",
  NORMAL: "normal",
  TANGENT: "tangent",
  TEXCOORD_0: "uv",
  TEXCOORD_1: "uv1",
  TEXCOORD_2: "uv2",
  TEXCOORD_3: "uv3",
  COLOR_0: "color",
  WEIGHTS_0: "skinWeight",
  JOINTS_0: "skinIndex"
};
var PATH_PROPERTIES = {
  scale: "scale",
  translation: "position",
  rotation: "quaternion",
  weights: "morphTargetInfluences"
};
var INTERPOLATION = {
  CUBICSPLINE: void 0,
  // We use a custom interpolant (GLTFCubicSplineInterpolation) for CUBICSPLINE tracks. Each
  // keyframe track will be initialized with a default interpolation type, then modified.
  LINEAR: InterpolateLinear,
  STEP: InterpolateDiscrete
};
var ALPHA_MODES = {
  OPAQUE: "OPAQUE",
  MASK: "MASK",
  BLEND: "BLEND"
};
function createDefaultMaterial(cache) {
  if (cache["DefaultMaterial"] === void 0) {
    cache["DefaultMaterial"] = new MeshStandardMaterial({
      color: 16777215,
      emissive: 0,
      metalness: 1,
      roughness: 1,
      transparent: false,
      depthTest: true,
      side: FrontSide
    });
  }
  return cache["DefaultMaterial"];
}
function addUnknownExtensionsToUserData(knownExtensions, object, objectDef) {
  for (const name in objectDef.extensions) {
    if (knownExtensions[name] === void 0) {
      object.userData.gltfExtensions = object.userData.gltfExtensions || {};
      object.userData.gltfExtensions[name] = objectDef.extensions[name];
    }
  }
}
function assignExtrasToUserData(object, gltfDef) {
  if (gltfDef.extras !== void 0) {
    if (typeof gltfDef.extras === "object") {
      Object.assign(object.userData, gltfDef.extras);
    } else {
      console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, " + gltfDef.extras);
    }
  }
}
function addMorphTargets(geometry, targets, parser) {
  let hasMorphPosition = false;
  let hasMorphNormal = false;
  let hasMorphColor = false;
  for (let i = 0, il = targets.length; i < il; i++) {
    const target = targets[i];
    if (target.POSITION !== void 0) hasMorphPosition = true;
    if (target.NORMAL !== void 0) hasMorphNormal = true;
    if (target.COLOR_0 !== void 0) hasMorphColor = true;
    if (hasMorphPosition && hasMorphNormal && hasMorphColor) break;
  }
  if (!hasMorphPosition && !hasMorphNormal && !hasMorphColor) return Promise.resolve(geometry);
  const pendingPositionAccessors = [];
  const pendingNormalAccessors = [];
  const pendingColorAccessors = [];
  for (let i = 0, il = targets.length; i < il; i++) {
    const target = targets[i];
    if (hasMorphPosition) {
      const pendingAccessor = target.POSITION !== void 0 ? parser.getDependency("accessor", target.POSITION) : geometry.attributes.position;
      pendingPositionAccessors.push(pendingAccessor);
    }
    if (hasMorphNormal) {
      const pendingAccessor = target.NORMAL !== void 0 ? parser.getDependency("accessor", target.NORMAL) : geometry.attributes.normal;
      pendingNormalAccessors.push(pendingAccessor);
    }
    if (hasMorphColor) {
      const pendingAccessor = target.COLOR_0 !== void 0 ? parser.getDependency("accessor", target.COLOR_0) : geometry.attributes.color;
      pendingColorAccessors.push(pendingAccessor);
    }
  }
  return Promise.all([
    Promise.all(pendingPositionAccessors),
    Promise.all(pendingNormalAccessors),
    Promise.all(pendingColorAccessors)
  ]).then(function(accessors) {
    const morphPositions = accessors[0];
    const morphNormals = accessors[1];
    const morphColors = accessors[2];
    if (hasMorphPosition) geometry.morphAttributes.position = morphPositions;
    if (hasMorphNormal) geometry.morphAttributes.normal = morphNormals;
    if (hasMorphColor) geometry.morphAttributes.color = morphColors;
    geometry.morphTargetsRelative = true;
    return geometry;
  });
}
function updateMorphTargets(mesh, meshDef) {
  mesh.updateMorphTargets();
  if (meshDef.weights !== void 0) {
    for (let i = 0, il = meshDef.weights.length; i < il; i++) {
      mesh.morphTargetInfluences[i] = meshDef.weights[i];
    }
  }
  if (meshDef.extras && Array.isArray(meshDef.extras.targetNames)) {
    const targetNames = meshDef.extras.targetNames;
    if (mesh.morphTargetInfluences.length === targetNames.length) {
      mesh.morphTargetDictionary = {};
      for (let i = 0, il = targetNames.length; i < il; i++) {
        mesh.morphTargetDictionary[targetNames[i]] = i;
      }
    } else {
      console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.");
    }
  }
}
function createPrimitiveKey(primitiveDef) {
  let geometryKey;
  const dracoExtension = primitiveDef.extensions && primitiveDef.extensions[EXTENSIONS.KHR_DRACO_MESH_COMPRESSION];
  if (dracoExtension) {
    geometryKey = "draco:" + dracoExtension.bufferView + ":" + dracoExtension.indices + ":" + createAttributesKey(dracoExtension.attributes);
  } else {
    geometryKey = primitiveDef.indices + ":" + createAttributesKey(primitiveDef.attributes) + ":" + primitiveDef.mode;
  }
  if (primitiveDef.targets !== void 0) {
    for (let i = 0, il = primitiveDef.targets.length; i < il; i++) {
      geometryKey += ":" + createAttributesKey(primitiveDef.targets[i]);
    }
  }
  return geometryKey;
}
function createAttributesKey(attributes) {
  let attributesKey = "";
  const keys = Object.keys(attributes).sort();
  for (let i = 0, il = keys.length; i < il; i++) {
    attributesKey += keys[i] + ":" + attributes[keys[i]] + ";";
  }
  return attributesKey;
}
function getNormalizedComponentScale(constructor) {
  switch (constructor) {
    case Int8Array:
      return 1 / 127;
    case Uint8Array:
      return 1 / 255;
    case Int16Array:
      return 1 / 32767;
    case Uint16Array:
      return 1 / 65535;
    default:
      throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.");
  }
}
function getImageURIMimeType(uri) {
  if (uri.search(/\.jpe?g($|\?)/i) > 0 || uri.search(/^data\:image\/jpeg/) === 0) return "image/jpeg";
  if (uri.search(/\.webp($|\?)/i) > 0 || uri.search(/^data\:image\/webp/) === 0) return "image/webp";
  if (uri.search(/\.ktx2($|\?)/i) > 0 || uri.search(/^data\:image\/ktx2/) === 0) return "image/ktx2";
  return "image/png";
}
var _identityMatrix = new Matrix42();
var GLTFParser = class {
  constructor(json = {}, options = {}) {
    this.json = json;
    this.extensions = {};
    this.plugins = {};
    this.options = options;
    this.cache = new GLTFRegistry();
    this.associations = /* @__PURE__ */ new Map();
    this.primitiveCache = {};
    this.nodeCache = {};
    this.meshCache = { refs: {}, uses: {} };
    this.cameraCache = { refs: {}, uses: {} };
    this.lightCache = { refs: {}, uses: {} };
    this.sourceCache = {};
    this.textureCache = {};
    this.nodeNamesUsed = {};
    let isSafari = false;
    let safariVersion = -1;
    let isFirefox = false;
    let firefoxVersion = -1;
    if (typeof navigator !== "undefined" && typeof navigator.userAgent !== "undefined") {
      const userAgent = navigator.userAgent;
      isSafari = /^((?!chrome|android).)*safari/i.test(userAgent) === true;
      const safariMatch = userAgent.match(/Version\/(\d+)/);
      safariVersion = isSafari && safariMatch ? parseInt(safariMatch[1], 10) : -1;
      isFirefox = userAgent.indexOf("Firefox") > -1;
      firefoxVersion = isFirefox ? userAgent.match(/Firefox\/([0-9]+)\./)[1] : -1;
    }
    if (typeof createImageBitmap === "undefined" || isSafari && safariVersion < 17 || isFirefox && firefoxVersion < 98) {
      this.textureLoader = new TextureLoader(this.options.manager);
    } else {
      this.textureLoader = new ImageBitmapLoader(this.options.manager);
    }
    this.textureLoader.setCrossOrigin(this.options.crossOrigin);
    this.textureLoader.setRequestHeader(this.options.requestHeader);
    this.fileLoader = new FileLoader(this.options.manager);
    this.fileLoader.setResponseType("arraybuffer");
    if (this.options.crossOrigin === "use-credentials") {
      this.fileLoader.setWithCredentials(true);
    }
  }
  setExtensions(extensions) {
    this.extensions = extensions;
  }
  setPlugins(plugins) {
    this.plugins = plugins;
  }
  parse(onLoad, onError) {
    const parser = this;
    const json = this.json;
    const extensions = this.extensions;
    this.cache.removeAll();
    this.nodeCache = {};
    this._invokeAll(function(ext) {
      return ext._markDefs && ext._markDefs();
    });
    Promise.all(this._invokeAll(function(ext) {
      return ext.beforeRoot && ext.beforeRoot();
    })).then(function() {
      return Promise.all([
        parser.getDependencies("scene"),
        parser.getDependencies("animation"),
        parser.getDependencies("camera")
      ]);
    }).then(function(dependencies) {
      const result = {
        scene: dependencies[0][json.scene || 0],
        scenes: dependencies[0],
        animations: dependencies[1],
        cameras: dependencies[2],
        asset: json.asset,
        parser,
        userData: {}
      };
      addUnknownExtensionsToUserData(extensions, result, json);
      assignExtrasToUserData(result, json);
      return Promise.all(parser._invokeAll(function(ext) {
        return ext.afterRoot && ext.afterRoot(result);
      })).then(function() {
        for (const scene2 of result.scenes) {
          scene2.updateMatrixWorld();
        }
        onLoad(result);
      });
    }).catch(onError);
  }
  /**
   * Marks the special nodes/meshes in json for efficient parse.
   *
   * @private
   */
  _markDefs() {
    const nodeDefs = this.json.nodes || [];
    const skinDefs = this.json.skins || [];
    const meshDefs = this.json.meshes || [];
    for (let skinIndex = 0, skinLength = skinDefs.length; skinIndex < skinLength; skinIndex++) {
      const joints2 = skinDefs[skinIndex].joints;
      for (let i = 0, il = joints2.length; i < il; i++) {
        nodeDefs[joints2[i]].isBone = true;
      }
    }
    for (let nodeIndex = 0, nodeLength = nodeDefs.length; nodeIndex < nodeLength; nodeIndex++) {
      const nodeDef = nodeDefs[nodeIndex];
      if (nodeDef.mesh !== void 0) {
        this._addNodeRef(this.meshCache, nodeDef.mesh);
        if (nodeDef.skin !== void 0) {
          meshDefs[nodeDef.mesh].isSkinnedMesh = true;
        }
      }
      if (nodeDef.camera !== void 0) {
        this._addNodeRef(this.cameraCache, nodeDef.camera);
      }
    }
  }
  /**
   * Counts references to shared node / Object3D resources. These resources
   * can be reused, or "instantiated", at multiple nodes in the scene
   * hierarchy. Mesh, Camera, and Light instances are instantiated and must
   * be marked. Non-scenegraph resources (like Materials, Geometries, and
   * Textures) can be reused directly and are not marked here.
   *
   * Example: CesiumMilkTruck sample model reuses "Wheel" meshes.
   *
   * @private
   * @param {Object} cache
   * @param {Object3D} index
   */
  _addNodeRef(cache, index) {
    if (index === void 0) return;
    if (cache.refs[index] === void 0) {
      cache.refs[index] = cache.uses[index] = 0;
    }
    cache.refs[index]++;
  }
  /**
   * Returns a reference to a shared resource, cloning it if necessary.
   *
   * @private
   * @param {Object} cache
   * @param {number} index
   * @param {Object} object
   * @return {Object}
   */
  _getNodeRef(cache, index, object) {
    if (cache.refs[index] <= 1) return object;
    const ref = object.clone();
    const updateMappings = (original, clone2) => {
      const mappings = this.associations.get(original);
      if (mappings != null) {
        this.associations.set(clone2, mappings);
      }
      for (const [i, child] of original.children.entries()) {
        updateMappings(child, clone2.children[i]);
      }
    };
    updateMappings(object, ref);
    ref.name += "_instance_" + cache.uses[index]++;
    return ref;
  }
  _invokeOne(func) {
    const extensions = Object.values(this.plugins);
    extensions.push(this);
    for (let i = 0; i < extensions.length; i++) {
      const result = func(extensions[i]);
      if (result) return result;
    }
    return null;
  }
  _invokeAll(func) {
    const extensions = Object.values(this.plugins);
    extensions.unshift(this);
    const pending = [];
    for (let i = 0; i < extensions.length; i++) {
      const result = func(extensions[i]);
      if (result) pending.push(result);
    }
    return pending;
  }
  /**
   * Requests the specified dependency asynchronously, with caching.
   *
   * @private
   * @param {string} type
   * @param {number} index
   * @return {Promise<Object3D|Material|Texture|AnimationClip|ArrayBuffer|Object>}
   */
  getDependency(type, index) {
    const cacheKey = type + ":" + index;
    let dependency = this.cache.get(cacheKey);
    if (!dependency) {
      switch (type) {
        case "scene":
          dependency = this.loadScene(index);
          break;
        case "node":
          dependency = this._invokeOne(function(ext) {
            return ext.loadNode && ext.loadNode(index);
          });
          break;
        case "mesh":
          dependency = this._invokeOne(function(ext) {
            return ext.loadMesh && ext.loadMesh(index);
          });
          break;
        case "accessor":
          dependency = this.loadAccessor(index);
          break;
        case "bufferView":
          dependency = this._invokeOne(function(ext) {
            return ext.loadBufferView && ext.loadBufferView(index);
          });
          break;
        case "buffer":
          dependency = this.loadBuffer(index);
          break;
        case "material":
          dependency = this._invokeOne(function(ext) {
            return ext.loadMaterial && ext.loadMaterial(index);
          });
          break;
        case "texture":
          dependency = this._invokeOne(function(ext) {
            return ext.loadTexture && ext.loadTexture(index);
          });
          break;
        case "skin":
          dependency = this.loadSkin(index);
          break;
        case "animation":
          dependency = this._invokeOne(function(ext) {
            return ext.loadAnimation && ext.loadAnimation(index);
          });
          break;
        case "camera":
          dependency = this.loadCamera(index);
          break;
        default:
          dependency = this._invokeOne(function(ext) {
            return ext != this && ext.getDependency && ext.getDependency(type, index);
          });
          if (!dependency) {
            throw new Error("Unknown type: " + type);
          }
          break;
      }
      this.cache.add(cacheKey, dependency);
    }
    return dependency;
  }
  /**
   * Requests all dependencies of the specified type asynchronously, with caching.
   *
   * @private
   * @param {string} type
   * @return {Promise<Array<Object>>}
   */
  getDependencies(type) {
    let dependencies = this.cache.get(type);
    if (!dependencies) {
      const parser = this;
      const defs = this.json[type + (type === "mesh" ? "es" : "s")] || [];
      dependencies = Promise.all(defs.map(function(def, index) {
        return parser.getDependency(type, index);
      }));
      this.cache.add(type, dependencies);
    }
    return dependencies;
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/blob/master/specification/2.0/README.md#buffers-and-buffer-views
   *
   * @private
   * @param {number} bufferIndex
   * @return {Promise<ArrayBuffer>}
   */
  loadBuffer(bufferIndex) {
    const bufferDef = this.json.buffers[bufferIndex];
    const loader = this.fileLoader;
    if (bufferDef.type && bufferDef.type !== "arraybuffer") {
      throw new Error("THREE.GLTFLoader: " + bufferDef.type + " buffer type is not supported.");
    }
    if (bufferDef.uri === void 0 && bufferIndex === 0) {
      return Promise.resolve(this.extensions[EXTENSIONS.KHR_BINARY_GLTF].body);
    }
    const options = this.options;
    return new Promise(function(resolve, reject) {
      loader.load(LoaderUtils.resolveURL(bufferDef.uri, options.path), resolve, void 0, function() {
        reject(new Error('THREE.GLTFLoader: Failed to load buffer "' + bufferDef.uri + '".'));
      });
    });
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/blob/master/specification/2.0/README.md#buffers-and-buffer-views
   *
   * @private
   * @param {number} bufferViewIndex
   * @return {Promise<ArrayBuffer>}
   */
  loadBufferView(bufferViewIndex) {
    const bufferViewDef = this.json.bufferViews[bufferViewIndex];
    return this.getDependency("buffer", bufferViewDef.buffer).then(function(buffer) {
      const byteLength = bufferViewDef.byteLength || 0;
      const byteOffset = bufferViewDef.byteOffset || 0;
      return buffer.slice(byteOffset, byteOffset + byteLength);
    });
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/blob/master/specification/2.0/README.md#accessors
   *
   * @private
   * @param {number} accessorIndex
   * @return {Promise<BufferAttribute|InterleavedBufferAttribute>}
   */
  loadAccessor(accessorIndex) {
    const parser = this;
    const json = this.json;
    const accessorDef = this.json.accessors[accessorIndex];
    if (accessorDef.bufferView === void 0 && accessorDef.sparse === void 0) {
      const itemSize = WEBGL_TYPE_SIZES[accessorDef.type];
      const TypedArray = WEBGL_COMPONENT_TYPES[accessorDef.componentType];
      const normalized = accessorDef.normalized === true;
      const array = new TypedArray(accessorDef.count * itemSize);
      return Promise.resolve(new BufferAttribute2(array, itemSize, normalized));
    }
    const pendingBufferViews = [];
    if (accessorDef.bufferView !== void 0) {
      pendingBufferViews.push(this.getDependency("bufferView", accessorDef.bufferView));
    } else {
      pendingBufferViews.push(null);
    }
    if (accessorDef.sparse !== void 0) {
      pendingBufferViews.push(this.getDependency("bufferView", accessorDef.sparse.indices.bufferView));
      pendingBufferViews.push(this.getDependency("bufferView", accessorDef.sparse.values.bufferView));
    }
    return Promise.all(pendingBufferViews).then(function(bufferViews) {
      const bufferView = bufferViews[0];
      const itemSize = WEBGL_TYPE_SIZES[accessorDef.type];
      const TypedArray = WEBGL_COMPONENT_TYPES[accessorDef.componentType];
      const elementBytes = TypedArray.BYTES_PER_ELEMENT;
      const itemBytes = elementBytes * itemSize;
      const byteOffset = accessorDef.byteOffset || 0;
      const byteStride = accessorDef.bufferView !== void 0 ? json.bufferViews[accessorDef.bufferView].byteStride : void 0;
      const normalized = accessorDef.normalized === true;
      let array, bufferAttribute;
      if (byteStride && byteStride !== itemBytes) {
        const ibSlice = Math.floor(byteOffset / byteStride);
        const ibCacheKey = "InterleavedBuffer:" + accessorDef.bufferView + ":" + accessorDef.componentType + ":" + ibSlice + ":" + accessorDef.count;
        let ib = parser.cache.get(ibCacheKey);
        if (!ib) {
          array = new TypedArray(bufferView, ibSlice * byteStride, accessorDef.count * byteStride / elementBytes);
          ib = new InterleavedBuffer2(array, byteStride / elementBytes);
          parser.cache.add(ibCacheKey, ib);
        }
        bufferAttribute = new InterleavedBufferAttribute2(ib, itemSize, byteOffset % byteStride / elementBytes, normalized);
      } else {
        if (bufferView === null) {
          array = new TypedArray(accessorDef.count * itemSize);
        } else {
          array = new TypedArray(bufferView, byteOffset, accessorDef.count * itemSize);
        }
        bufferAttribute = new BufferAttribute2(array, itemSize, normalized);
      }
      if (accessorDef.sparse !== void 0) {
        const itemSizeIndices = WEBGL_TYPE_SIZES.SCALAR;
        const TypedArrayIndices = WEBGL_COMPONENT_TYPES[accessorDef.sparse.indices.componentType];
        const byteOffsetIndices = accessorDef.sparse.indices.byteOffset || 0;
        const byteOffsetValues = accessorDef.sparse.values.byteOffset || 0;
        const sparseIndices = new TypedArrayIndices(bufferViews[1], byteOffsetIndices, accessorDef.sparse.count * itemSizeIndices);
        const sparseValues = new TypedArray(bufferViews[2], byteOffsetValues, accessorDef.sparse.count * itemSize);
        if (bufferView !== null) {
          bufferAttribute = new BufferAttribute2(bufferAttribute.array.slice(), bufferAttribute.itemSize, bufferAttribute.normalized);
        }
        bufferAttribute.normalized = false;
        for (let i = 0, il = sparseIndices.length; i < il; i++) {
          const index = sparseIndices[i];
          bufferAttribute.setX(index, sparseValues[i * itemSize]);
          if (itemSize >= 2) bufferAttribute.setY(index, sparseValues[i * itemSize + 1]);
          if (itemSize >= 3) bufferAttribute.setZ(index, sparseValues[i * itemSize + 2]);
          if (itemSize >= 4) bufferAttribute.setW(index, sparseValues[i * itemSize + 3]);
          if (itemSize >= 5) throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.");
        }
        bufferAttribute.normalized = normalized;
      }
      return bufferAttribute;
    });
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/tree/master/specification/2.0#textures
   *
   * @private
   * @param {number} textureIndex
   * @return {Promise<?Texture>}
   */
  loadTexture(textureIndex) {
    const json = this.json;
    const options = this.options;
    const textureDef = json.textures[textureIndex];
    const sourceIndex = textureDef.source;
    const sourceDef = json.images[sourceIndex];
    let loader = this.textureLoader;
    if (sourceDef.uri) {
      const handler = options.manager.getHandler(sourceDef.uri);
      if (handler !== null) loader = handler;
    }
    return this.loadTextureImage(textureIndex, sourceIndex, loader);
  }
  loadTextureImage(textureIndex, sourceIndex, loader) {
    const parser = this;
    const json = this.json;
    const textureDef = json.textures[textureIndex];
    const sourceDef = json.images[sourceIndex];
    const cacheKey = (sourceDef.uri || sourceDef.bufferView) + ":" + textureDef.sampler;
    if (this.textureCache[cacheKey]) {
      return this.textureCache[cacheKey];
    }
    const promise = this.loadImageSource(sourceIndex, loader).then(function(texture) {
      texture.flipY = false;
      texture.name = textureDef.name || sourceDef.name || "";
      if (texture.name === "" && typeof sourceDef.uri === "string" && sourceDef.uri.startsWith("data:image/") === false) {
        texture.name = sourceDef.uri;
      }
      const samplers = json.samplers || {};
      const sampler = samplers[textureDef.sampler] || {};
      texture.magFilter = WEBGL_FILTERS[sampler.magFilter] || LinearFilter;
      texture.minFilter = WEBGL_FILTERS[sampler.minFilter] || LinearMipmapLinearFilter;
      texture.wrapS = WEBGL_WRAPPINGS[sampler.wrapS] || RepeatWrapping;
      texture.wrapT = WEBGL_WRAPPINGS[sampler.wrapT] || RepeatWrapping;
      texture.generateMipmaps = !texture.isCompressedTexture && texture.minFilter !== NearestFilter && texture.minFilter !== LinearFilter;
      parser.associations.set(texture, { textures: textureIndex });
      return texture;
    }).catch(function() {
      return null;
    });
    this.textureCache[cacheKey] = promise;
    return promise;
  }
  loadImageSource(sourceIndex, loader) {
    const parser = this;
    const json = this.json;
    const options = this.options;
    if (this.sourceCache[sourceIndex] !== void 0) {
      return this.sourceCache[sourceIndex].then((texture) => texture.clone());
    }
    const sourceDef = json.images[sourceIndex];
    const URL2 = self.URL || self.webkitURL;
    let sourceURI = sourceDef.uri || "";
    let isObjectURL = false;
    if (sourceDef.bufferView !== void 0) {
      sourceURI = parser.getDependency("bufferView", sourceDef.bufferView).then(function(bufferView) {
        isObjectURL = true;
        const blob = new Blob([bufferView], { type: sourceDef.mimeType });
        sourceURI = URL2.createObjectURL(blob);
        return sourceURI;
      });
    } else if (sourceDef.uri === void 0) {
      throw new Error("THREE.GLTFLoader: Image " + sourceIndex + " is missing URI and bufferView");
    }
    const promise = Promise.resolve(sourceURI).then(function(sourceURI2) {
      return new Promise(function(resolve, reject) {
        let onLoad = resolve;
        if (loader.isImageBitmapLoader === true) {
          onLoad = function(imageBitmap) {
            const texture = new Texture(imageBitmap);
            texture.needsUpdate = true;
            resolve(texture);
          };
        }
        loader.load(LoaderUtils.resolveURL(sourceURI2, options.path), onLoad, void 0, reject);
      });
    }).then(function(texture) {
      if (isObjectURL === true) {
        URL2.revokeObjectURL(sourceURI);
      }
      assignExtrasToUserData(texture, sourceDef);
      texture.userData.mimeType = sourceDef.mimeType || getImageURIMimeType(sourceDef.uri);
      return texture;
    }).catch(function(error) {
      console.error("THREE.GLTFLoader: Couldn't load texture", sourceURI);
      throw error;
    });
    this.sourceCache[sourceIndex] = promise;
    return promise;
  }
  /**
   * Asynchronously assigns a texture to the given material parameters.
   *
   * @private
   * @param {Object} materialParams
   * @param {string} mapName
   * @param {Object} mapDef
   * @param {string} [colorSpace]
   * @return {Promise<Texture>}
   */
  assignTexture(materialParams, mapName, mapDef, colorSpace) {
    const parser = this;
    return this.getDependency("texture", mapDef.index).then(function(texture) {
      if (!texture) return null;
      if (mapDef.texCoord !== void 0 && mapDef.texCoord > 0) {
        texture = texture.clone();
        texture.channel = mapDef.texCoord;
      }
      if (parser.extensions[EXTENSIONS.KHR_TEXTURE_TRANSFORM]) {
        const transform = mapDef.extensions !== void 0 ? mapDef.extensions[EXTENSIONS.KHR_TEXTURE_TRANSFORM] : void 0;
        if (transform) {
          const gltfReference = parser.associations.get(texture);
          texture = parser.extensions[EXTENSIONS.KHR_TEXTURE_TRANSFORM].extendTexture(texture, transform);
          parser.associations.set(texture, gltfReference);
        }
      }
      if (colorSpace !== void 0) {
        texture.colorSpace = colorSpace;
      }
      materialParams[mapName] = texture;
      return texture;
    });
  }
  /**
   * Assigns final material to a Mesh, Line, or Points instance. The instance
   * already has a material (generated from the glTF material options alone)
   * but reuse of the same glTF material may require multiple threejs materials
   * to accommodate different primitive types, defines, etc. New materials will
   * be created if necessary, and reused from a cache.
   *
   * @private
   * @param {Object3D} mesh Mesh, Line, or Points instance.
   */
  assignFinalMaterial(mesh) {
    const geometry = mesh.geometry;
    let material = mesh.material;
    const useDerivativeTangents = geometry.attributes.tangent === void 0;
    const useVertexColors = geometry.attributes.color !== void 0;
    const useFlatShading = geometry.attributes.normal === void 0;
    if (mesh.isPoints) {
      const cacheKey = "PointsMaterial:" + material.uuid;
      let pointsMaterial = this.cache.get(cacheKey);
      if (!pointsMaterial) {
        pointsMaterial = new PointsMaterial();
        Material.prototype.copy.call(pointsMaterial, material);
        pointsMaterial.color.copy(material.color);
        pointsMaterial.map = material.map;
        pointsMaterial.sizeAttenuation = false;
        this.cache.add(cacheKey, pointsMaterial);
      }
      material = pointsMaterial;
    } else if (mesh.isLine) {
      const cacheKey = "LineBasicMaterial:" + material.uuid;
      let lineMaterial = this.cache.get(cacheKey);
      if (!lineMaterial) {
        lineMaterial = new LineBasicMaterial();
        Material.prototype.copy.call(lineMaterial, material);
        lineMaterial.color.copy(material.color);
        lineMaterial.map = material.map;
        this.cache.add(cacheKey, lineMaterial);
      }
      material = lineMaterial;
    }
    if (useDerivativeTangents || useVertexColors || useFlatShading) {
      let cacheKey = "ClonedMaterial:" + material.uuid + ":";
      if (useDerivativeTangents) cacheKey += "derivative-tangents:";
      if (useVertexColors) cacheKey += "vertex-colors:";
      if (useFlatShading) cacheKey += "flat-shading:";
      let cachedMaterial = this.cache.get(cacheKey);
      if (!cachedMaterial) {
        cachedMaterial = material.clone();
        if (useVertexColors) cachedMaterial.vertexColors = true;
        if (useFlatShading) cachedMaterial.flatShading = true;
        if (useDerivativeTangents) {
          if (cachedMaterial.normalScale) cachedMaterial.normalScale.y *= -1;
          if (cachedMaterial.clearcoatNormalScale) cachedMaterial.clearcoatNormalScale.y *= -1;
        }
        this.cache.add(cacheKey, cachedMaterial);
        this.associations.set(cachedMaterial, this.associations.get(material));
      }
      material = cachedMaterial;
    }
    mesh.material = material;
  }
  getMaterialType() {
    return MeshStandardMaterial;
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/blob/master/specification/2.0/README.md#materials
   *
   * @private
   * @param {number} materialIndex
   * @return {Promise<Material>}
   */
  loadMaterial(materialIndex) {
    const parser = this;
    const json = this.json;
    const extensions = this.extensions;
    const materialDef = json.materials[materialIndex];
    let materialType;
    const materialParams = {};
    const materialExtensions = materialDef.extensions || {};
    const pending = [];
    if (materialExtensions[EXTENSIONS.KHR_MATERIALS_UNLIT]) {
      const kmuExtension = extensions[EXTENSIONS.KHR_MATERIALS_UNLIT];
      materialType = kmuExtension.getMaterialType();
      pending.push(kmuExtension.extendParams(materialParams, materialDef, parser));
    } else {
      const metallicRoughness = materialDef.pbrMetallicRoughness || {};
      materialParams.color = new Color(1, 1, 1);
      materialParams.opacity = 1;
      if (Array.isArray(metallicRoughness.baseColorFactor)) {
        const array = metallicRoughness.baseColorFactor;
        materialParams.color.setRGB(array[0], array[1], array[2], LinearSRGBColorSpace);
        materialParams.opacity = array[3];
      }
      if (metallicRoughness.baseColorTexture !== void 0) {
        pending.push(parser.assignTexture(materialParams, "map", metallicRoughness.baseColorTexture, SRGBColorSpace));
      }
      materialParams.metalness = metallicRoughness.metallicFactor !== void 0 ? metallicRoughness.metallicFactor : 1;
      materialParams.roughness = metallicRoughness.roughnessFactor !== void 0 ? metallicRoughness.roughnessFactor : 1;
      if (metallicRoughness.metallicRoughnessTexture !== void 0) {
        pending.push(parser.assignTexture(materialParams, "metalnessMap", metallicRoughness.metallicRoughnessTexture));
        pending.push(parser.assignTexture(materialParams, "roughnessMap", metallicRoughness.metallicRoughnessTexture));
      }
      materialType = this._invokeOne(function(ext) {
        return ext.getMaterialType && ext.getMaterialType(materialIndex);
      });
      pending.push(Promise.all(this._invokeAll(function(ext) {
        return ext.extendMaterialParams && ext.extendMaterialParams(materialIndex, materialParams);
      })));
    }
    if (materialDef.doubleSided === true) {
      materialParams.side = DoubleSide;
    }
    const alphaMode = materialDef.alphaMode || ALPHA_MODES.OPAQUE;
    if (alphaMode === ALPHA_MODES.BLEND) {
      materialParams.transparent = true;
      materialParams.depthWrite = false;
    } else {
      materialParams.transparent = false;
      if (alphaMode === ALPHA_MODES.MASK) {
        materialParams.alphaTest = materialDef.alphaCutoff !== void 0 ? materialDef.alphaCutoff : 0.5;
      }
    }
    if (materialDef.normalTexture !== void 0 && materialType !== MeshBasicMaterial) {
      pending.push(parser.assignTexture(materialParams, "normalMap", materialDef.normalTexture));
      materialParams.normalScale = new Vector2(1, 1);
      if (materialDef.normalTexture.scale !== void 0) {
        const scale = materialDef.normalTexture.scale;
        materialParams.normalScale.set(scale, scale);
      }
    }
    if (materialDef.occlusionTexture !== void 0 && materialType !== MeshBasicMaterial) {
      pending.push(parser.assignTexture(materialParams, "aoMap", materialDef.occlusionTexture));
      if (materialDef.occlusionTexture.strength !== void 0) {
        materialParams.aoMapIntensity = materialDef.occlusionTexture.strength;
      }
    }
    if (materialDef.emissiveFactor !== void 0 && materialType !== MeshBasicMaterial) {
      const emissiveFactor = materialDef.emissiveFactor;
      materialParams.emissive = new Color().setRGB(emissiveFactor[0], emissiveFactor[1], emissiveFactor[2], LinearSRGBColorSpace);
    }
    if (materialDef.emissiveTexture !== void 0 && materialType !== MeshBasicMaterial) {
      pending.push(parser.assignTexture(materialParams, "emissiveMap", materialDef.emissiveTexture, SRGBColorSpace));
    }
    return Promise.all(pending).then(function() {
      const material = new materialType(materialParams);
      if (materialDef.name) material.name = materialDef.name;
      assignExtrasToUserData(material, materialDef);
      parser.associations.set(material, { materials: materialIndex });
      if (materialDef.extensions) addUnknownExtensionsToUserData(extensions, material, materialDef);
      return material;
    });
  }
  /**
   * When Object3D instances are targeted by animation, they need unique names.
   *
   * @private
   * @param {string} originalName
   * @return {string}
   */
  createUniqueName(originalName) {
    const sanitizedName = PropertyBinding.sanitizeNodeName(originalName || "");
    if (sanitizedName in this.nodeNamesUsed) {
      return sanitizedName + "_" + ++this.nodeNamesUsed[sanitizedName];
    } else {
      this.nodeNamesUsed[sanitizedName] = 0;
      return sanitizedName;
    }
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/blob/master/specification/2.0/README.md#geometry
   *
   * Creates BufferGeometries from primitives.
   *
   * @private
   * @param {Array<GLTF.Primitive>} primitives
   * @return {Promise<Array<BufferGeometry>>}
   */
  loadGeometries(primitives) {
    const parser = this;
    const extensions = this.extensions;
    const cache = this.primitiveCache;
    function createDracoPrimitive(primitive) {
      return extensions[EXTENSIONS.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(primitive, parser).then(function(geometry) {
        return addPrimitiveAttributes(geometry, primitive, parser);
      });
    }
    const pending = [];
    for (let i = 0, il = primitives.length; i < il; i++) {
      const primitive = primitives[i];
      const cacheKey = createPrimitiveKey(primitive);
      const cached = cache[cacheKey];
      if (cached) {
        pending.push(cached.promise);
      } else {
        let geometryPromise;
        if (primitive.extensions && primitive.extensions[EXTENSIONS.KHR_DRACO_MESH_COMPRESSION]) {
          geometryPromise = createDracoPrimitive(primitive);
        } else {
          geometryPromise = addPrimitiveAttributes(new BufferGeometry2(), primitive, parser);
        }
        cache[cacheKey] = { primitive, promise: geometryPromise };
        pending.push(geometryPromise);
      }
    }
    return Promise.all(pending);
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/blob/master/specification/2.0/README.md#meshes
   *
   * @private
   * @param {number} meshIndex
   * @return {Promise<Group|Mesh|SkinnedMesh|Line|Points>}
   */
  loadMesh(meshIndex) {
    const parser = this;
    const json = this.json;
    const extensions = this.extensions;
    const meshDef = json.meshes[meshIndex];
    const primitives = meshDef.primitives;
    const pending = [];
    for (let i = 0, il = primitives.length; i < il; i++) {
      const material = primitives[i].material === void 0 ? createDefaultMaterial(this.cache) : this.getDependency("material", primitives[i].material);
      pending.push(material);
    }
    pending.push(parser.loadGeometries(primitives));
    return Promise.all(pending).then(function(results) {
      const materials = results.slice(0, results.length - 1);
      const geometries = results[results.length - 1];
      const meshes = [];
      for (let i = 0, il = geometries.length; i < il; i++) {
        const geometry = geometries[i];
        const primitive = primitives[i];
        let mesh;
        const material = materials[i];
        if (primitive.mode === WEBGL_CONSTANTS.TRIANGLES || primitive.mode === WEBGL_CONSTANTS.TRIANGLE_STRIP || primitive.mode === WEBGL_CONSTANTS.TRIANGLE_FAN || primitive.mode === void 0) {
          mesh = meshDef.isSkinnedMesh === true ? new SkinnedMesh(geometry, material) : new Mesh(geometry, material);
          if (mesh.isSkinnedMesh === true) {
            mesh.normalizeSkinWeights();
          }
          if (primitive.mode === WEBGL_CONSTANTS.TRIANGLE_STRIP) {
            mesh.geometry = toTrianglesDrawMode(mesh.geometry, TriangleStripDrawMode2);
          } else if (primitive.mode === WEBGL_CONSTANTS.TRIANGLE_FAN) {
            mesh.geometry = toTrianglesDrawMode(mesh.geometry, TriangleFanDrawMode2);
          }
        } else if (primitive.mode === WEBGL_CONSTANTS.LINES) {
          mesh = new LineSegments(geometry, material);
        } else if (primitive.mode === WEBGL_CONSTANTS.LINE_STRIP) {
          mesh = new Line(geometry, material);
        } else if (primitive.mode === WEBGL_CONSTANTS.LINE_LOOP) {
          mesh = new LineLoop(geometry, material);
        } else if (primitive.mode === WEBGL_CONSTANTS.POINTS) {
          mesh = new Points(geometry, material);
        } else {
          throw new Error("THREE.GLTFLoader: Primitive mode unsupported: " + primitive.mode);
        }
        if (Object.keys(mesh.geometry.morphAttributes).length > 0) {
          updateMorphTargets(mesh, meshDef);
        }
        mesh.name = parser.createUniqueName(meshDef.name || "mesh_" + meshIndex);
        assignExtrasToUserData(mesh, meshDef);
        if (primitive.extensions) addUnknownExtensionsToUserData(extensions, mesh, primitive);
        parser.assignFinalMaterial(mesh);
        meshes.push(mesh);
      }
      for (let i = 0, il = meshes.length; i < il; i++) {
        parser.associations.set(meshes[i], {
          meshes: meshIndex,
          primitives: i
        });
      }
      if (meshes.length === 1) {
        if (meshDef.extensions) addUnknownExtensionsToUserData(extensions, meshes[0], meshDef);
        return meshes[0];
      }
      const group = new Group();
      if (meshDef.extensions) addUnknownExtensionsToUserData(extensions, group, meshDef);
      parser.associations.set(group, { meshes: meshIndex });
      for (let i = 0, il = meshes.length; i < il; i++) {
        group.add(meshes[i]);
      }
      return group;
    });
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/tree/master/specification/2.0#cameras
   *
   * @private
   * @param {number} cameraIndex
   * @return {Promise<Camera>|undefined}
   */
  loadCamera(cameraIndex) {
    let camera;
    const cameraDef = this.json.cameras[cameraIndex];
    const params = cameraDef[cameraDef.type];
    if (!params) {
      console.warn("THREE.GLTFLoader: Missing camera parameters.");
      return;
    }
    if (cameraDef.type === "perspective") {
      camera = new PerspectiveCamera(MathUtils2.radToDeg(params.yfov), params.aspectRatio || 1, params.znear || 1, params.zfar || 2e6);
    } else if (cameraDef.type === "orthographic") {
      camera = new OrthographicCamera(-params.xmag, params.xmag, params.ymag, -params.ymag, params.znear, params.zfar);
    }
    if (cameraDef.name) camera.name = this.createUniqueName(cameraDef.name);
    assignExtrasToUserData(camera, cameraDef);
    return Promise.resolve(camera);
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/tree/master/specification/2.0#skins
   *
   * @private
   * @param {number} skinIndex
   * @return {Promise<Skeleton>}
   */
  loadSkin(skinIndex) {
    const skinDef = this.json.skins[skinIndex];
    const pending = [];
    for (let i = 0, il = skinDef.joints.length; i < il; i++) {
      pending.push(this._loadNodeShallow(skinDef.joints[i]));
    }
    if (skinDef.inverseBindMatrices !== void 0) {
      pending.push(this.getDependency("accessor", skinDef.inverseBindMatrices));
    } else {
      pending.push(null);
    }
    return Promise.all(pending).then(function(results) {
      const inverseBindMatrices = results.pop();
      const jointNodes = results;
      const bones = [];
      const boneInverses = [];
      for (let i = 0, il = jointNodes.length; i < il; i++) {
        const jointNode = jointNodes[i];
        if (jointNode) {
          bones.push(jointNode);
          const mat = new Matrix42();
          if (inverseBindMatrices !== null) {
            mat.fromArray(inverseBindMatrices.array, i * 16);
          }
          boneInverses.push(mat);
        } else {
          console.warn('THREE.GLTFLoader: Joint "%s" could not be found.', skinDef.joints[i]);
        }
      }
      return new Skeleton(bones, boneInverses);
    });
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/tree/master/specification/2.0#animations
   *
   * @private
   * @param {number} animationIndex
   * @return {Promise<AnimationClip>}
   */
  loadAnimation(animationIndex) {
    const json = this.json;
    const parser = this;
    const animationDef = json.animations[animationIndex];
    const animationName = animationDef.name ? animationDef.name : "animation_" + animationIndex;
    const pendingNodes = [];
    const pendingInputAccessors = [];
    const pendingOutputAccessors = [];
    const pendingSamplers = [];
    const pendingTargets = [];
    for (let i = 0, il = animationDef.channels.length; i < il; i++) {
      const channel = animationDef.channels[i];
      const sampler = animationDef.samplers[channel.sampler];
      const target = channel.target;
      const name = target.node;
      const input = animationDef.parameters !== void 0 ? animationDef.parameters[sampler.input] : sampler.input;
      const output = animationDef.parameters !== void 0 ? animationDef.parameters[sampler.output] : sampler.output;
      if (target.node === void 0) continue;
      pendingNodes.push(this.getDependency("node", name));
      pendingInputAccessors.push(this.getDependency("accessor", input));
      pendingOutputAccessors.push(this.getDependency("accessor", output));
      pendingSamplers.push(sampler);
      pendingTargets.push(target);
    }
    return Promise.all([
      Promise.all(pendingNodes),
      Promise.all(pendingInputAccessors),
      Promise.all(pendingOutputAccessors),
      Promise.all(pendingSamplers),
      Promise.all(pendingTargets)
    ]).then(function(dependencies) {
      const nodes = dependencies[0];
      const inputAccessors = dependencies[1];
      const outputAccessors = dependencies[2];
      const samplers = dependencies[3];
      const targets = dependencies[4];
      const tracks = [];
      for (let i = 0, il = nodes.length; i < il; i++) {
        const node = nodes[i];
        const inputAccessor = inputAccessors[i];
        const outputAccessor = outputAccessors[i];
        const sampler = samplers[i];
        const target = targets[i];
        if (node === void 0) continue;
        if (node.updateMatrix) {
          node.updateMatrix();
        }
        const createdTracks = parser._createAnimationTracks(node, inputAccessor, outputAccessor, sampler, target);
        if (createdTracks) {
          for (let k = 0; k < createdTracks.length; k++) {
            tracks.push(createdTracks[k]);
          }
        }
      }
      const animation = new AnimationClip2(animationName, void 0, tracks);
      assignExtrasToUserData(animation, animationDef);
      return animation;
    });
  }
  createNodeMesh(nodeIndex) {
    const json = this.json;
    const parser = this;
    const nodeDef = json.nodes[nodeIndex];
    if (nodeDef.mesh === void 0) return null;
    return parser.getDependency("mesh", nodeDef.mesh).then(function(mesh) {
      const node = parser._getNodeRef(parser.meshCache, nodeDef.mesh, mesh);
      if (nodeDef.weights !== void 0) {
        node.traverse(function(o) {
          if (!o.isMesh) return;
          for (let i = 0, il = nodeDef.weights.length; i < il; i++) {
            o.morphTargetInfluences[i] = nodeDef.weights[i];
          }
        });
      }
      return node;
    });
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/tree/master/specification/2.0#nodes-and-hierarchy
   *
   * @private
   * @param {number} nodeIndex
   * @return {Promise<Object3D>}
   */
  loadNode(nodeIndex) {
    const json = this.json;
    const parser = this;
    const nodeDef = json.nodes[nodeIndex];
    const nodePending = parser._loadNodeShallow(nodeIndex);
    const childPending = [];
    const childrenDef = nodeDef.children || [];
    for (let i = 0, il = childrenDef.length; i < il; i++) {
      childPending.push(parser.getDependency("node", childrenDef[i]));
    }
    const skeletonPending = nodeDef.skin === void 0 ? Promise.resolve(null) : parser.getDependency("skin", nodeDef.skin);
    return Promise.all([
      nodePending,
      Promise.all(childPending),
      skeletonPending
    ]).then(function(results) {
      const node = results[0];
      const children = results[1];
      const skeleton = results[2];
      if (skeleton !== null) {
        node.traverse(function(mesh) {
          if (!mesh.isSkinnedMesh) return;
          mesh.bind(skeleton, _identityMatrix);
        });
      }
      for (let i = 0, il = children.length; i < il; i++) {
        node.add(children[i]);
      }
      if (node.userData.pivot !== void 0 && children.length > 0) {
        const pivot = node.userData.pivot;
        const pivotChild = children[0];
        node.pivot = new Vector34().fromArray(pivot);
        node.position.x -= pivot[0];
        node.position.y -= pivot[1];
        node.position.z -= pivot[2];
        pivotChild.position.set(0, 0, 0);
        delete node.userData.pivot;
      }
      return node;
    });
  }
  // ._loadNodeShallow() parses a single node.
  // skin and child nodes are created and added in .loadNode() (no '_' prefix).
  _loadNodeShallow(nodeIndex) {
    const json = this.json;
    const extensions = this.extensions;
    const parser = this;
    if (this.nodeCache[nodeIndex] !== void 0) {
      return this.nodeCache[nodeIndex];
    }
    const nodeDef = json.nodes[nodeIndex];
    const nodeName = nodeDef.name ? parser.createUniqueName(nodeDef.name) : "";
    const pending = [];
    const meshPromise = parser._invokeOne(function(ext) {
      return ext.createNodeMesh && ext.createNodeMesh(nodeIndex);
    });
    if (meshPromise) {
      pending.push(meshPromise);
    }
    if (nodeDef.camera !== void 0) {
      pending.push(parser.getDependency("camera", nodeDef.camera).then(function(camera) {
        return parser._getNodeRef(parser.cameraCache, nodeDef.camera, camera);
      }));
    }
    parser._invokeAll(function(ext) {
      return ext.createNodeAttachment && ext.createNodeAttachment(nodeIndex);
    }).forEach(function(promise) {
      pending.push(promise);
    });
    this.nodeCache[nodeIndex] = Promise.all(pending).then(function(objects) {
      let node;
      if (nodeDef.isBone === true) {
        node = new Bone();
      } else if (objects.length > 1) {
        node = new Group();
      } else if (objects.length === 1) {
        node = objects[0];
      } else {
        node = new Object3D();
      }
      if (node !== objects[0]) {
        for (let i = 0, il = objects.length; i < il; i++) {
          node.add(objects[i]);
        }
      }
      if (nodeDef.name) {
        node.userData.name = nodeDef.name;
        node.name = nodeName;
      }
      assignExtrasToUserData(node, nodeDef);
      if (nodeDef.extensions) addUnknownExtensionsToUserData(extensions, node, nodeDef);
      if (nodeDef.matrix !== void 0) {
        const matrix = new Matrix42();
        matrix.fromArray(nodeDef.matrix);
        node.applyMatrix4(matrix);
      } else {
        if (nodeDef.translation !== void 0) {
          node.position.fromArray(nodeDef.translation);
        }
        if (nodeDef.rotation !== void 0) {
          node.quaternion.fromArray(nodeDef.rotation);
        }
        if (nodeDef.scale !== void 0) {
          node.scale.fromArray(nodeDef.scale);
        }
      }
      if (!parser.associations.has(node)) {
        parser.associations.set(node, {});
      } else if (nodeDef.mesh !== void 0 && parser.meshCache.refs[nodeDef.mesh] > 1) {
        const mapping = parser.associations.get(node);
        parser.associations.set(node, { ...mapping });
      }
      parser.associations.get(node).nodes = nodeIndex;
      return node;
    });
    return this.nodeCache[nodeIndex];
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/tree/master/specification/2.0#scenes
   *
   * @private
   * @param {number} sceneIndex
   * @return {Promise<Group>}
   */
  loadScene(sceneIndex) {
    const extensions = this.extensions;
    const sceneDef = this.json.scenes[sceneIndex];
    const parser = this;
    const scene2 = new Group();
    if (sceneDef.name) scene2.name = parser.createUniqueName(sceneDef.name);
    assignExtrasToUserData(scene2, sceneDef);
    if (sceneDef.extensions) addUnknownExtensionsToUserData(extensions, scene2, sceneDef);
    const nodeIds = sceneDef.nodes || [];
    const pending = [];
    for (let i = 0, il = nodeIds.length; i < il; i++) {
      pending.push(parser.getDependency("node", nodeIds[i]));
    }
    return Promise.all(pending).then(function(nodes) {
      for (let i = 0, il = nodes.length; i < il; i++) {
        const node = nodes[i];
        if (node.parent !== null) {
          scene2.add(clone(node));
        } else {
          scene2.add(node);
        }
      }
      const reduceAssociations = (node) => {
        const reducedAssociations = /* @__PURE__ */ new Map();
        for (const [key, value] of parser.associations) {
          if (key instanceof Material || key instanceof Texture) {
            reducedAssociations.set(key, value);
          }
        }
        node.traverse((node2) => {
          const mappings = parser.associations.get(node2);
          if (mappings != null) {
            reducedAssociations.set(node2, mappings);
          }
        });
        return reducedAssociations;
      };
      parser.associations = reduceAssociations(scene2);
      return scene2;
    });
  }
  _createAnimationTracks(node, inputAccessor, outputAccessor, sampler, target) {
    const tracks = [];
    const targetName = node.name ? node.name : node.uuid;
    const targetNames = [];
    function collectMorphTargets(object) {
      if (object.morphTargetInfluences) {
        targetNames.push(object.name ? object.name : object.uuid);
      }
    }
    if (PATH_PROPERTIES[target.path] === PATH_PROPERTIES.weights) {
      collectMorphTargets(node);
      if (node.isGroup) {
        node.children.forEach(collectMorphTargets);
      }
    } else {
      targetNames.push(targetName);
    }
    let TypedKeyframeTrack;
    switch (PATH_PROPERTIES[target.path]) {
      case PATH_PROPERTIES.weights:
        TypedKeyframeTrack = NumberKeyframeTrack;
        break;
      case PATH_PROPERTIES.rotation:
        TypedKeyframeTrack = QuaternionKeyframeTrack2;
        break;
      case PATH_PROPERTIES.translation:
      case PATH_PROPERTIES.scale:
        TypedKeyframeTrack = VectorKeyframeTrack2;
        break;
      default:
        switch (outputAccessor.itemSize) {
          case 1:
            TypedKeyframeTrack = NumberKeyframeTrack;
            break;
          case 2:
          case 3:
          default:
            TypedKeyframeTrack = VectorKeyframeTrack2;
            break;
        }
        break;
    }
    const interpolation = sampler.interpolation !== void 0 ? INTERPOLATION[sampler.interpolation] : InterpolateLinear;
    const outputArray = this._getArrayFromAccessor(outputAccessor);
    for (let j = 0, jl = targetNames.length; j < jl; j++) {
      const track2 = new TypedKeyframeTrack(
        targetNames[j] + "." + PATH_PROPERTIES[target.path],
        inputAccessor.array,
        outputArray,
        interpolation
      );
      if (sampler.interpolation === "CUBICSPLINE") {
        this._createCubicSplineTrackInterpolant(track2);
      }
      tracks.push(track2);
    }
    return tracks;
  }
  _getArrayFromAccessor(accessor) {
    let outputArray = accessor.array;
    if (accessor.normalized) {
      const scale = getNormalizedComponentScale(outputArray.constructor);
      const scaled = new Float32Array(outputArray.length);
      for (let j = 0, jl = outputArray.length; j < jl; j++) {
        scaled[j] = outputArray[j] * scale;
      }
      outputArray = scaled;
    }
    return outputArray;
  }
  _createCubicSplineTrackInterpolant(track2) {
    track2.createInterpolant = function InterpolantFactoryMethodGLTFCubicSpline(result) {
      const interpolantType = this instanceof QuaternionKeyframeTrack2 ? GLTFCubicSplineQuaternionInterpolant : GLTFCubicSplineInterpolant;
      return new interpolantType(this.times, this.values, this.getValueSize() / 3, result);
    };
    track2.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline = true;
  }
};
function computeBounds(geometry, primitiveDef, parser) {
  const attributes = primitiveDef.attributes;
  const box = new Box3();
  if (attributes.POSITION !== void 0) {
    const accessor = parser.json.accessors[attributes.POSITION];
    const min = accessor.min;
    const max = accessor.max;
    if (min !== void 0 && max !== void 0) {
      box.set(
        new Vector34(min[0], min[1], min[2]),
        new Vector34(max[0], max[1], max[2])
      );
      if (accessor.normalized) {
        const boxScale = getNormalizedComponentScale(WEBGL_COMPONENT_TYPES[accessor.componentType]);
        box.min.multiplyScalar(boxScale);
        box.max.multiplyScalar(boxScale);
      }
    } else {
      console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");
      return;
    }
  } else {
    return;
  }
  const targets = primitiveDef.targets;
  if (targets !== void 0) {
    const maxDisplacement = new Vector34();
    const vector = new Vector34();
    for (let i = 0, il = targets.length; i < il; i++) {
      const target = targets[i];
      if (target.POSITION !== void 0) {
        const accessor = parser.json.accessors[target.POSITION];
        const min = accessor.min;
        const max = accessor.max;
        if (min !== void 0 && max !== void 0) {
          vector.setX(Math.max(Math.abs(min[0]), Math.abs(max[0])));
          vector.setY(Math.max(Math.abs(min[1]), Math.abs(max[1])));
          vector.setZ(Math.max(Math.abs(min[2]), Math.abs(max[2])));
          if (accessor.normalized) {
            const boxScale = getNormalizedComponentScale(WEBGL_COMPONENT_TYPES[accessor.componentType]);
            vector.multiplyScalar(boxScale);
          }
          maxDisplacement.max(vector);
        } else {
          console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");
        }
      }
    }
    box.expandByVector(maxDisplacement);
  }
  geometry.boundingBox = box;
  const sphere = new Sphere();
  box.getCenter(sphere.center);
  sphere.radius = box.min.distanceTo(box.max) / 2;
  geometry.boundingSphere = sphere;
}
function addPrimitiveAttributes(geometry, primitiveDef, parser) {
  const attributes = primitiveDef.attributes;
  const pending = [];
  function assignAttributeAccessor(accessorIndex, attributeName) {
    return parser.getDependency("accessor", accessorIndex).then(function(accessor) {
      geometry.setAttribute(attributeName, accessor);
    });
  }
  for (const gltfAttributeName in attributes) {
    const threeAttributeName = ATTRIBUTES[gltfAttributeName] || gltfAttributeName.toLowerCase();
    if (threeAttributeName in geometry.attributes) continue;
    pending.push(assignAttributeAccessor(attributes[gltfAttributeName], threeAttributeName));
  }
  if (primitiveDef.indices !== void 0 && !geometry.index) {
    const accessor = parser.getDependency("accessor", primitiveDef.indices).then(function(accessor2) {
      geometry.setIndex(accessor2);
    });
    pending.push(accessor);
  }
  if (ColorManagement.workingColorSpace !== LinearSRGBColorSpace && "COLOR_0" in attributes) {
    console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${ColorManagement.workingColorSpace}" not supported.`);
  }
  assignExtrasToUserData(geometry, primitiveDef);
  computeBounds(geometry, primitiveDef, parser);
  return Promise.all(pending).then(function() {
    return primitiveDef.targets !== void 0 ? addMorphTargets(geometry, primitiveDef.targets, parser) : geometry;
  });
}

// flight-drive.ts
import { MathUtils as MathUtils3, Vector3 as Vector36 } from "three";
var pitchLimit = MathUtils3.degToRad(70);
var pitchInertia = 45;
var mass = 115;
function bindFlightPitch(world2) {
  const runtime = world2.humanoid;
  const right = new Vector36();
  let generation = 0, target = 0, active = false;
  world2.onReset(() => {
    generation++;
    target = 0;
    active = false;
  });
  onFixedEffects(world2, ({ deltaSeconds: dt }) => {
    if (runtime.simulation.actors.get('rider')?.vehicle?.spec.id !== "rocketwing" || world2.playerInputHeld) {
      target = 0;
      active = false;
      return;
    }
    const simulation = runtime.simulation;
    const vehicle = simulation.vehicles.find((v) => v.spec.id === "rocketwing");
    const flight = vehicle?.motion.aircraft;
    if (!vehicle || !flight || vehicle.grounded || vehicle.submerged) {
      target = 0;
      active = false;
      return;
    }
    const lift = runtime.inspectControls().lastApplied?.input.lift ?? 0;
    if (!active) {
      target = vehicle.pitch;
      active = true;
    }
    target = MathUtils3.damp(target, lift * pitchLimit, 3, dt);
    right.set(1, 0, 0).applyQuaternion(vehicle.rotation);
    const pitchRate = MathUtils3.clamp((target - vehicle.pitch) * 3, -1, 1);
    const acceleration = MathUtils3.clamp((-pitchRate - flight.angularVelocity.dot(right)) * 60, -18, 18);
    const torque = right.clone().multiplyScalar(pitchInertia * acceleration * dt);
    const horizontalSpeed = Math.hypot(vehicle.velocity.x, vehicle.velocity.z);
    const verticalTarget = MathUtils3.clamp(Math.tan(vehicle.pitch) * horizontalSpeed, -45, 45);
    const verticalAcceleration = Math.abs(lift) > 0.01 ? MathUtils3.clamp((verticalTarget - vehicle.velocity.y) * 4, -20, 20) : 0;
    const revision = generation;
    queueMicrotask(() => {
      if (revision !== generation || runtime.simulation !== simulation || world2.playerInputHeld) return;
      const result = simulation.environment.applyVehicleImpulse("rocketwing", [0, mass * verticalAcceleration * dt, 0], void 0, torque.toArray());
      vehicle.velocity.copy(result.linear);
      flight.angularVelocity.copy(result.angular);
    });
  });
}

// ground-speed.ts
import { MathUtils as MathUtils4, Vector3 as Vector37 } from "three";
const reverseSpeed = { capra: 2.2, dirtbike: 2.8, snowmobile: 3.0, hoverboard: 3.0 };
function bindGroundSpeed(world2) {
  const runtime = world2.humanoid;
  let generation = 0;
  world2.onReset(() => {
    generation++;
  });
  onFixedEffects(world2, ({ deltaSeconds: dt }) => {
    const simulation = runtime.simulation;
    const vehicle = simulation.actors.get('rider')?.vehicle;
    const id = vehicle?.spec.id;
    if (!id || reverseSpeed[id] || world2.playerInputHeld) return;
    if (!vehicle || vehicle.submerged || !["ski", "sled", "motorcycle", "hover"].includes(vehicle.spec.mode)) return;
    const contact = vehicle.spec.mode === "hover" ? !vehicle.motion.hover?.airborne : vehicle.motion.wheelPhysics?.wheels.some((w) => w.contact) ?? vehicle.grounded;
    if (!contact || (runtime.inspectControls().lastApplied?.input.forward ?? 0) >= -0.05) return;
    const horizontal = new Vector37(vehicle.velocity.x, 0, vehicle.velocity.z);
    const speed = horizontal.length();
    const drop = Math.min(speed, MathUtils4.clamp(vehicle.spec.brakeDeceleration, 12, 28) * dt);
    const change = horizontal.multiplyScalar(speed < 0.75 ? -1 : speed > 0 ? -drop / speed : 0);
    const mass2 = vehicle.spec.wheelPhysics?.mass ?? vehicle.spec.bodyPhysics?.mass ?? 100;
    const revision = generation;
    queueMicrotask(() => {
      if (revision !== generation || runtime.simulation !== simulation || world2.playerInputHeld) return;
      if (simulation.environment.hasVehicleRig(id)) {
        const result = simulation.environment.applyVehicleImpulse(id, change.clone().multiplyScalar(mass2).toArray());
        vehicle.velocity.copy(result.linear);
        const motion = vehicle.motion.wheelPhysics ?? vehicle.motion.body;
        if (motion) motion.angularVelocity.copy(result.angular);
      } else {
        vehicle.velocity.add(change);
      }
    });
  });
}

// snow-trails.ts


// slope.ts
import {
  BoxGeometry,
  BufferGeometry as BufferGeometry3,
  CatmullRomCurve3,
  Color as Color2,
  ConeGeometry,
  Float32BufferAttribute as Float32BufferAttribute2,
  Group as Group2,
  InstancedMesh as InstancedMesh2,
  Mesh as Mesh2,
  MeshLambertMaterial,
  Object3D as Object3D3,
  Vector3 as Vector38,
  MathUtils as MathUtils5
} from "three";
var finishZ = 2710;
var summitAltitude = filmLayout.baseAltitude;
var courseHalfWidth = 8.5;
var halfWidth = filmLayout.halfWidth;
var runoutZ = terrainEndZ;
var path = new CatmullRomCurve3([
  [0, 0],
  [0, 32],
  [22, 49],
  [63, 63],
  [77, 80],
  [70, 104],
  [27, 123],
  [-73, 159],
  [-110, 184],
  [-100, 213],
  [-29, 246],
  [112, 298],
  [153, 339],
  [119, 389],
  [-185, 490],
  [-211, 530],
  [-174, 570],
  [202, 687],
  [244, 754],
  [162, 833],
  [-192, 980],
  [-205, 1047],
  [-80, 1130],
  [100, 1240],
  [72, 1360],
  [-160, 1550],
  [-199, 1710],
  [-124, 1870],
  [252, 2085],
  [276, 2230],
  [188, 2360],
  [-258, 2610],
  [-287, 2770],
  [-199, 2900],
  [245, 3195],
  [272, 3340],
  [171, 3520],
  [-263, 3810],
  [-285, 3945],
  [-193, 4120],
  [239, 4425],
  [268, 4560],
  [213, 4700],
  [-271, 4980],
  [-286, 5115],
  [-191, 5250],
  [208, 5540],
  [236, 5660],
  [114, 5810],
  [-206, 6060],
  [-166, 6240],
  [0, finishZ]
].map(([x, z]) => new Vector38(x * 0.72, 0, z)), false, "centripetal");
path.arcLengthDivisions = 2400;
var track = path.getSpacedPoints(1400);
var trackSegments = track.slice(1).map((end, i) => {
  const start = track[i];
  return {
    x: start.x,
    z: start.z,
    dx: end.x - start.x,
    dz: end.z - start.z,
    minZ: Math.min(start.z, end.z),
    maxZ: Math.max(start.z, end.z)
  };
});
var snowRidges = [
  { x: 0, z: 65, width: 48, shoulder: 9, bowl: 7 },
  { x: -12, z: 145, width: 73, shoulder: 12, bowl: 12 },
  { x: 24, z: 245, width: 90, shoulder: 13, bowl: 13 },
  { x: -20, z: 375, width: 96, shoulder: 15, bowl: 15 },
  { x: 0, z: 520, width: 92, shoulder: 14, bowl: 16 },
  { x: 10, z: 690, width: 115, shoulder: 16, bowl: 18 },
  { x: -12, z: 875, width: 122, shoulder: 16, bowl: 21 },
  { x: 16, z: 1064, width: 118, shoulder: 17, bowl: 20 },
  { x: 0, z: 1260, width: 125, shoulder: 14, bowl: 18 },
  { x: 82, z: 92, width: 40, shoulder: 10, bowl: 10 },
  { x: -128, z: 203, width: 57, shoulder: 11, bowl: 13 },
  { x: 153, z: 340, width: 63, shoulder: 14, bowl: 16 },
  { x: -220, z: 530, width: 80, shoulder: 13, bowl: 17 },
  { x: 225, z: 753, width: 81, shoulder: 16, bowl: 18 },
  { x: -193, z: 1046, width: 68, shoulder: 14, bowl: 17 },
  { x: -49, z: 1560, width: 140, shoulder: 17, bowl: 21 },
  { x: 35, z: 1880, width: 160, shoulder: 15, bowl: 22 },
  { x: 220, z: 2200, width: 105, shoulder: 17, bowl: 19 },
  { x: -110, z: 2480, width: 140, shoulder: 16, bowl: 18 },
  { x: 16, z: 2760, width: 156, shoulder: 17, bowl: 23 },
  { x: -140, z: 3150, width: 100, shoulder: 19, bowl: 23 },
  { x: 160, z: 3450, width: 133, shoulder: 16, bowl: 21 },
  { x: -34, z: 3800, width: 152, shoulder: 17, bowl: 20 },
  { x: -210, z: 4090, width: 110, shoulder: 15, bowl: 16 },
  { x: 34, z: 4520, width: 148, shoulder: 17, bowl: 23 },
  { x: -170, z: 4960, width: 132, shoulder: 16, bowl: 21 },
  { x: 0, z: 5400, width: 164, shoulder: 16, bowl: 18 },
  { x: 102, z: 5740, width: 154, shoulder: 17, bowl: 21 },
  { x: -26, z: 6140, width: 168, shoulder: 16, bowl: 22 }
];
function ridgeHeight(x, z) {
  let height = 0;
  for (const ridge of snowRidges) {
    const across = x - ridge.x;
    if (Math.abs(across) >= ridge.width || z < ridge.z - 55 || z > ridge.z + 83) continue;
    const distance = z - ridge.z - across * 0.13 - 2.6 * Math.sin(across * 0.083);
    const shoulder = Math.pow(MathUtils5.clamp((distance + 32) / 32, 0, 1), 1.75);
    const fall = MathUtils5.smoothstep(distance, 0, 15);
    const bowl = MathUtils5.smoothstep(distance, 1, 13) - MathUtils5.smoothstep(distance, 22, 68);
    const blend = 1 - MathUtils5.smoothstep(Math.abs(across), ridge.width * 0.24, ridge.width);
    height += blend * (ridge.shoulder * (shoulder - fall) - ridge.bowl * bowl);
  }
  return height;
}
var gullies = [
  { start: 58, end: 630, x: -66, drift: -0.16, width: 36, depth: 12, bend: 22 },
  { start: 96, end: 805, x: 87, drift: 0.1, width: 32, depth: 10, bend: 28 },
  { start: 414, end: 1240, x: -120, drift: -0.12, width: 46, depth: 18, bend: 36 },
  { start: 595, end: 1405, x: 185, drift: -0.09, width: 50, depth: 17, bend: 39 },
  { start: 1430, end: 3590, x: -156, drift: 0.061, width: 63, depth: 22, bend: 43 },
  { start: 1740, end: 4390, x: 120, drift: 0.042, width: 70, depth: 25, bend: 46 },
  { start: 3190, end: 5540, x: -202, drift: 0.042, width: 68, depth: 20, bend: 52 },
  { start: 4120, end: 6260, x: 150, drift: -0.041, width: 67, depth: 21, bend: 48 }
];
function flankHeight(x, z) {
  let height = 0;
  for (const gully of gullies) {
    if (z <= gully.start || z >= gully.end) continue;
    const t = z - gully.start;
    const center = gully.x + t * gully.drift + gully.bend * Math.sin(t / 156);
    const side = (x - center) / gully.width;
    if (Math.abs(side) > 2.3) continue;
    const mouth = MathUtils5.smoothstep(t, 0, 90) * (1 - MathUtils5.smoothstep(z, gully.end - 135, gully.end));
    const channel = Math.exp(-side * side * 2.6);
    const bank = Math.exp(-((Math.abs(side) - 1.1) ** 2) * 5.2);
    height += mouth * gully.depth * (0.42 * bank - channel);
  }
  return height;
}
function mainSnowGrade(z) {
  const distance = Math.max(0, z - 65);
  const shapedRun = Math.min(distance, 1395);
  const lowerFace = Math.min(Math.max(distance - 1395, 0), 4950);
  const smoothing = 8 * MathUtils5.smoothstep(z, 6335, 6500);
  return summitAltitude - shapedRun * .16 - lowerFace * .12 + smoothing - descentDrop(z);
}
function baseSnowHeight(x, z) {
  const start = MathUtils5.smoothstep(z, 65, 130);
  const valley = 1 - MathUtils5.smoothstep(z, 6100, 6460);
  const fold = Math.sin(z / 114 + x / 91) * 5 + Math.sin(x / 70 - z / 76) * 3;
  const ridge = Math.pow(Math.abs(x) / halfWidth, 2.1) * 36;
  const openness = openFaceWeight(x, z);
  const shoulder = valleyShoulderHeight(x, z) * (1 - .97 * openness);
  const flank = (ridgeHeight(x, z) * .45 * (1 - openness) + flankHeight(x, z) * .6 * (1 - .82 * openness)) *
    (1 - MathUtils5.smoothstep(z, 1800, 2070));
  const relief = mainSnowGrade(z) + start * (fold * valley + ridge + flank) + shoulder +
    separateFacesRelief(x, z) + lowerValleyRelief(x, z) + distantValleyRelief(x, z);
  const rock = headlandRock(x, z);
  const outcrop = rock > 0 ? alpineRockSteps(x, relief, z, rock * .67) : 0;
  return gradeValleyOutlets(relief + outcrop, x, z, summitAltitude) + erosionHeight(x, z);
}
// Small level pads support buildings without stretching them over an inclined snow face.
function uncutSnowHeight(x, z) {
  let y = baseSnowHeight(x, z) + campRelief(x, z);
  const access = accessRoadWeight(z);
  if (access > 0) {
    const road = sampleRoute(z);
    const blend = 1 - MathUtils5.smoothstep(Math.abs(x - road.x), road.width * .5, road.width * .5 + 17);
    if (blend > 0) {
      const grade = z > 337 && z < 471
        ? baseSnowHeight(sampleRoute(399).x, 399) - (z - 399) * .19
        : baseSnowHeight(road.x, z);
      y = MathUtils5.lerp(y, grade, blend * access);
    }
  }
  let padBlend = 0, weightedElevation = 0, totalWeight = 0;
  for (const pad of filmCabins) {
    const radius = Math.hypot(pad.width * .5 + .75, pad.depth * .5 + 3.2) + 4.5;
    const blend = 1 - MathUtils5.smoothstep(Math.hypot(x - pad.x, z - pad.z), radius, radius + 16);
    // A neighbouring apron cannot pull the core of a building pad off grade.
    if (blend === 0) continue;
    const elevation = baseSnowHeight(pad.x, pad.z);
    if (blend === 1) return elevation;
    const weight = blend ** 2 / (1 - blend);
    padBlend = Math.max(padBlend, blend);
    weightedElevation += weight * elevation;
    totalWeight += weight;
  }
  return totalWeight ? MathUtils5.lerp(y, weightedElevation / totalWeight, padBlend) : y;
}
var winterGrade = createWinterGrade(uncutSnowHeight);
function snowHeight(x, z) {
  return winterGrade.grade(x, z, uncutSnowHeight(x, z));
}
function glacierFloor(x, z) {
  return snowHeight(x, z) - icePassOverburden(x, z) + icePassFloorLift(z);
}
function courseDistance(x, z, segments) {
  let closest = Infinity;
  for (const segment of segments) {
    const dx = x - segment.x, dz = z - segment.z;
    const t = MathUtils5.clamp((dx * segment.dx + dz * segment.dz) / (segment.dx ** 2 + segment.dz ** 2), 0, 1);
    closest = Math.min(closest, (dx - t * segment.dx) ** 2 + (dz - t * segment.dz) ** 2);
  }
  return Math.sqrt(closest);
}
function snowfieldSection(fromZ, toZ, downhill, across, material, rowSpacing = 1) {
  const positions = [], colors = [], indices = [], snowPacking = [];
  const stepX = 2 * halfWidth / across;
  const powder = new Color2("#f5f8fb"), groomed = new Color2("#c9dae5");
  const exposedRock = new Color2("#7d98ad"), spurRock = new Color2('#777873');
  const steepGranite = new Color2('#545b63');
  const leeSnow = new Color2('#c8d9eb'), windCrust = new Color2('#e0e8ee');
  const fractureRock = new Color2('#5c5854'), shelteredSnow = new Color2('#bccdd9');
  const color = new Color2();
  for (let row = 0; row <= downhill; row++) {
    const z = MathUtils5.lerp(fromZ, toZ, (row / downhill) ** rowSpacing);
    const road = material.vertexColors ? sampleRoute(z) : null;
    const access = material.vertexColors ? accessRoadWeight(z) : 0;
    for (let column = 0; column <= across; column++) {
      const stagger = row % 2 && column > 0 && column < across ? .5 : 0;
      const x = -halfWidth + (column + stagger) * stepX;
      const y = snowHeight(x, z);
      positions.push(x, y, z);
      if (material.vertexColors) {
        const packed = access * (1 - MathUtils5.smoothstep(Math.abs(x - road.x), road.width * .32, road.width * .5 + 4));
        const fall = (snowHeight(x, z - 2) - snowHeight(x, z + 2)) / 4;
        color.copy(powder).lerp(groomed, packed * 0.34).lerp(exposedRock, 0.42 * MathUtils5.smoothstep(fall, 0.78, 2.1));
        const landform = Math.max(valleyShoulderHeight(x, z) * (1 - .97 * openFaceWeight(x, z)), lowerValleyRock(x, z) * 28);
        const headland = headlandRock(x, z);
        if (headland > 0 || landform > 5 || z > 450 && z < 2790 && Math.abs(x) < 570) {
          const cross = (snowHeight(x - 2, z) - snowHeight(x + 2, z)) / 4;
          const slope = Math.hypot(fall, cross);
          const exposure = mountainExposure(x, y, z, slope);
          if (headland > 0) {
            color.lerp(leeSnow, .41 * MathUtils5.smoothstep(-cross, .28, .73))
              .lerp(windCrust, .62 * MathUtils5.smoothstep(cross, .28, .72));
            const rock = MathUtils5.smoothstep(slope, .78, 1.73) * (.19 + .87 * exposure);
            color.lerp(steepGranite, Math.min(.96, 1.17 * headland * rock));
          }
          color.lerp(spurRock, exposure * .91 * MathUtils5.smoothstep(landform, 5, 22));
          const { stone, basinSnow } = erosionSurface(x, y, z, slope);
          color.lerp(shelteredSnow, basinSnow * .36).lerp(fractureRock, stone * .97);
        }
        const driftWarp = 22 * (terrainNoise(x * .004, z * .005) - .5);
        const snowVariation = .049 * terrainNoise((x + driftWarp) * .021, (z + x * .40) * .012);
        color.multiplyScalar(1 - snowVariation * MathUtils5.smoothstep(z, 14, 30));
        colors.push(color.r, color.g, color.b);
        snowPacking.push(packed);
      }
      if (row < downhill && column < across) {
        const index = row * (across + 1) + column;
        const next = index + across + 1;
        if (row % 2 === 0) {
          indices.push(index, next, index + 1, index + 1, next, next + 1);
        } else {
          indices.push(index, next, next + 1, index, next + 1, index + 1);
        }
      }
    }
  }
  const geometry = new BufferGeometry3();
  geometry.setAttribute("position", new Float32BufferAttribute2(positions, 3));
  geometry.setIndex(indices);
  if (material.vertexColors) {
    geometry.setAttribute("color", new Float32BufferAttribute2(colors, 3));
    geometry.setAttribute("alpinePacked", new Float32BufferAttribute2(snowPacking, 1));
    geometry.computeVertexNormals();
  }
  const surface = new Mesh2(geometry, material);
  surface.userData.snowColumns = across;
  return surface;
}
function makeSnowfield() {
  const snow = new MeshLambertMaterial({ vertexColors: true });
  snow.userData.terrain = 'snow-road';
  const collisionMaterial = new MeshLambertMaterial();
  const columns = 360;
  return [[14, 690, 234], [690, 1220, 184], [1220, 1800, 202], [1800, 2270, 164], [2270, runoutZ, 206]].map(([from, to, rows]) => {
    // Nearly equilateral triangles keep the rolling snow inside the runtime's 4 m edge limit.
    // Every section starts and ends on an unstaggered row, so adjacent sections meet exactly.
    // The two meshes sample the same triangles, so a ski contact and the visible snow agree.
    const visible = snowfieldSection(from, to, rows, columns, snow);
    const collisionGeometry = new BufferGeometry3();
    collisionGeometry.setAttribute('position', visible.geometry.getAttribute('position'));
    // Keep the exact rendered triangles on both fall lines and the valley floor. The outer walls are scenery.
    const indices = [], full = visible.geometry.index.array;
    const { startZ, length, approach } = lowerIcePass, exitZ = startZ + length;
    const cut = from < startZ + 1.6 && to > startZ - approach || from < exitZ + 3.2 && to > exitZ - 1.6;
    const exposed = cut ? [] : null;
    const step = 2 * halfWidth / columns;
    for (let row = 0; row < rows; row++) {
      const z = MathUtils5.lerp(from, to, (row + .5) / rows);
      const [left, right] = snowCollisionBounds(z, halfWidth);
      const first = Math.floor((left + halfWidth) / step), last = Math.ceil((right + halfWidth) / step);
      if (!cut || z < lowerIcePass.startZ - lowerIcePass.approach || z > lowerIcePass.startZ + lowerIcePass.length + lowerIcePass.approach) {
        indices.push(...full.subarray((row * columns + first) * 6, (row * columns + last) * 6));
        exposed?.push(...full.subarray(row * columns * 6, (row + 1) * columns * 6));
        continue;
      }
      for (let col = 0; col < columns; col++) {
        if (cutIcePassPortal(-halfWidth + (col + .75) * step, z)) continue;
        const start = (row * columns + col) * 6;
        exposed.push(...full.subarray(start, start + 6));
        if (col >= first && col < last) indices.push(...full.subarray(start, start + 6));
      }
    }
    if (exposed) {
      visible.userData.samplingIndex = visible.geometry.index;
      visible.geometry.setIndex(exposed);
    }
    collisionGeometry.setIndex(indices);
    const collision = new Mesh2(collisionGeometry, collisionMaterial);
    collision.userData.snowColumns = columns;
    collision.layers.set(1);
    return { collision, visible };
  });
}
function stitchSnowfieldNormals(surfaces) {
  const normal = new Vector38(), nextNormal = new Vector38();
  for (let i = 1; i < surfaces.length; i++) {
    const previous = surfaces[i - 1].geometry.getAttribute('normal');
    const next = surfaces[i].geometry.getAttribute('normal');
    const columns = surfaces[i].userData.snowColumns + 1;
    const edge = previous.count - columns;
    for (let column = 0; column < columns; column++) {
      normal.fromBufferAttribute(previous, edge + column).add(nextNormal.fromBufferAttribute(next, column)).normalize();
      previous.setXYZ(edge + column, normal.x, normal.y, normal.z);
      next.setXYZ(column, normal.x, normal.y, normal.z);
    }
  }
}
function makeCourseMarks() {
  const group = new Group2();
  const anchors = [[], []];
  for (let i = 3; i < track.length - 12; i += 5) {
    const point = track[i], next = track[i + 1];
    const side = new Vector38(next.z - point.z, 0, point.x - next.x).normalize();
    for (const [index, direction] of [-1, 1].entries()) {
      const anchor = point.clone().addScaledVector(side, courseHalfWidth * direction);
      anchor.y = snowHeight(anchor.x, anchor.z);
      anchors[index].push(anchor);
    }
  }
  const posts = new InstancedMesh2(
    new BoxGeometry(0.105, 2.6, 0.105),
    new MeshLambertMaterial({ color: "#ecf8fc" }),
    anchors[0].length + anchors[1].length
  );
  const bannerGeometry = new BoxGeometry(1.12, 0.62, 0.065);
  const marker = new Object3D3();
  let postIndex = 0;
  for (const [index, positions] of anchors.entries()) {
    const direction = index === 0 ? -1 : 1;
    const banners = new InstancedMesh2(
      bannerGeometry,
      new MeshLambertMaterial({ color: index === 0 ? "#1a67ab" : "#d95038" }),
      positions.length
    );
    positions.forEach((anchor, i) => {
      marker.position.set(anchor.x, anchor.y + 1.2, anchor.z);
      marker.updateMatrix();
      posts.setMatrixAt(postIndex++, marker.matrix);
      marker.position.set(anchor.x + 0.46 * direction, anchor.y + 2.2, anchor.z);
      marker.updateMatrix();
      banners.setMatrixAt(i, marker.matrix);
    });
    group.add(banners);
  }
  group.add(posts);
  return group;
}
function makeValleyMarker() {
  const marker = new Group2();
  const blue = new MeshLambertMaterial({ color: "#195782" });
  const orange = new MeshLambertMaterial({ color: "#d95038" });
  for (const x of [-38, 38]) {
    const post = new Mesh2(new BoxGeometry(1.3, 8, 1.3), blue);
    post.position.set(x, snowHeight(x, finishZ) + 4, finishZ);
    marker.add(post);
  }
  const beam = new Mesh2(new BoxGeometry(77, 1.45, 1.2), orange);
  beam.position.set(0, snowHeight(0, finishZ) + 7.25, finishZ);
  marker.add(beam);
  return marker;
}
function mountainHeight(side, t, z) {
  const x = side * (halfWidth + t * 1350);
  const boundary = snowHeight(side * halfWidth, z);
  const tangent = t < .16 && z >= 14
    ? (boundary - snowHeight(side * (halfWidth - 6), z)) * t * 225 * (1 - MathUtils5.smoothstep(t, 0, .16))
    : 0;
  const blend = MathUtils5.smoothstep(t, 0, 0.22);
  const spurs = [
    [530, 0.4, 310, 260],
    [1150, 0.68, 470, 540],
    [2020, 0.48, 400, 660],
    [2940, 0.78, 570, 1030],
    [3890, 0.53, 470, 1180],
    [4890, 0.82, 620, 1320],
    [5900, 0.48, 460, 1410],
    [6890, 0.75, 600, 1590]
  ];
  let crest = 0;
  for (const [cz, ct, spread, height] of spurs) {
    const along = (z - cz - (side < 0 ? 185 : -160)) / spread;
    const across = (t - ct - 0.06 * Math.sin(z / 280 + side)) / 0.24;
    crest += height * Math.exp(-along * along * 0.75 - across * across * 0.65);
  }
  const spurMask = Math.sin(Math.PI * Math.min(1, (t - 0.08) / 0.94));
  const erosion = Math.pow(Math.abs(Math.sin(z * (0.009 + side * 0.0011) + t * 9 + Math.sin(z / 140) * 1.1)), 1.6);
  const flutes = 118 * (terrainNoise(z * .0072 + t * 3.1, t * 11 + 7 * side) - .5) * spurMask;
  const crestCut = 80 * erosion * spurMask;
  const ridge = 210 * Math.pow(Math.sin(Math.PI * t), 0.8);
  const channel = 50 * Math.pow(Math.max(0, Math.sin(z / 130 + t * 21 + side)), 4);
  const northernBase = (1 - MathUtils5.smoothstep(z, -1630, -195)) * 330 * (1 - MathUtils5.smoothstep(t, .13, .64));
  const near = MathUtils5.smoothstep(z, -990, -520) * (1 - MathUtils5.smoothstep(z, 2000, 2890));
  const authored = valleyMassifHeight(side, t, z) * near;
  const distant = crest * (1 + 0.13 * Math.sin(z / 163 + side)) * (1 - .82 * near);
  const bulk = boundary + tangent - northernBase + northRidgeHeight(side, t, z) * (1 - .68 * near) + authored + sculptAlpineRange(side, t, z)
    + blend * (distant + ridge * (1 - near * .56) + flutes - channel - crestCut) - 100 * t * t;
  const ledgeStrength = blend * MathUtils5.smoothstep(bulk - boundary, 61, 370) * (.32 + .68 * near);
  return bulk + (ledgeStrength ? alpineRockSteps(x, bulk, z, ledgeStrength) : 0);
}
function makeMountainFlanks() {
  const surfaces = [];
  const material = new MeshLambertMaterial({ vertexColors: true });
  material.userData.terrain = 'ridge';
  material.userData.snowfieldHalfWidth = halfWidth;
  material.userData.rockScan = true;
  const snow = new Color2("#e7f0f8");
  const shadedSnow = new Color2('#afc5d7');
  const westStone = new Color2('#3f4856'), westEdge = new Color2('#6b6058');
  const eastStone = new Color2('#535961'), eastEdge = new Color2('#82817b');
  const valleySnow = new Color2("#f5f8fb");
  const tint = new Color2();
  for (const side of [-1, 1]) for (const [from, to] of [[-1640, 1400], [1400, 3e3], [3e3, 4600], [4600, 6200], [6200, 7300]]) {
    surfaces.push(mountainPatch(side, from, to, 2));
    if (from < 3000) {
      surfaces.push(mountainPatch(side, from, to, 1));
      surfaces.push(mountainPatch(side, from, to, 0));
    }
  }
  function mountainPatch(side, from, to, lod) {
    const detailed = lod < 2;
    const rows = Math.ceil((to - from) / [6.1, 7.5, 14][lod]), columns = [174, 140, 76][lod];
    const positions = [], colors = [], indices = [];
    const stone = side < 0 ? westStone : eastStone, fracturedRock = side < 0 ? westEdge : eastEdge;
    const faceHeight = (t, z) => mountainHeight(side, t, z) + (detailed ? mountainRelief(side, t, z) : 0)
      + (lod === 0 ? ridgeScarp(side, t, z) : 0);
    for (let row = 0; row <= rows; row++) for (let col = 0; col <= columns; col++) {
      const t = col / columns, z = MathUtils5.lerp(from, to, row / rows);
      const x = side * (halfWidth + t * 1350), y = faceHeight(t, z);
      positions.push(x, y, z);
      const crossSlope = Math.abs(faceHeight(Math.min(1, t + 3e-3), z) - faceHeight(Math.max(0, t - 3e-3), z)) / 8.1;
      const alongSlope = Math.abs(faceHeight(t, z + 3) - faceHeight(t, z - 3)) / 6;
      const strata = Math.sin(y / 26 + x / 109 + Math.sin(z / 110) * 0.5);
      const bareSlope = Math.max(crossSlope, alongSlope) + strata * 0.20;
      const slope = Math.hypot(crossSlope, alongSlope);
      const rock = detailed ? mountainExposure(x, y, z, slope) : MathUtils5.smoothstep(bareSlope, .43, 1.03);
      const exposure = (lod === 0 ? Math.pow(rock, .82) : rock) * MathUtils5.smoothstep(t, .12, .34);
      const drift = terrainNoise(z * .018 + side * t * 16, t * 13 + .4 * side);
      const bed = terrainNoise(y * .025 - z * .013, x * .014 + z * .003);
      tint.copy(snow).lerp(shadedSnow, (1 - exposure) * .37 * MathUtils5.smoothstep(drift, .24, .72))
        .lerp(stone, exposure).lerp(fracturedRock, .54 * exposure * bed);
      const snowTone = 1 - .049 * terrainNoise((x + 22 * (terrainNoise(x * .004, z * .005) - .5)) * .021, (z + x * .40) * .012);
      const toe = 1 - MathUtils5.smoothstep(t, .008, .13);
      tint.lerp(valleySnow, toe).multiplyScalar(MathUtils5.lerp(1, snowTone, toe));
      colors.push(tint.r, tint.g, tint.b);
      if (row < rows && col < columns) {
        const a = row * (columns + 1) + col, b = a + columns + 1;
        if (side > 0) indices.push(a, b, a + 1, a + 1, b, b + 1);
        else indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const geometry = new BufferGeometry3();
    geometry.setAttribute("position", new Float32BufferAttribute2(positions, 3));
    geometry.setAttribute("color", new Float32BufferAttribute2(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const surface = new Mesh2(geometry, material);
    if (from < 3000) surface.userData.modelDetail = [[4, 4], [3, 3], [0, 1]][lod];
    surface.userData.castPresentationShadow = false;
    return surface;
  }
  return surfaces;
}
function makeAlpineLandmarks() {
  const group = new Group2();
  const trees = new InstancedMesh2(new ConeGeometry(2.5, 12, 6), new MeshLambertMaterial({ color: "#5d7378" }), 34);
  const marker = new Object3D3();
  for (let i = 0; i < trees.count; i++) {
    const side = i % 2 === 0 ? -1 : 1, x = side * (200 + i * 67 % 43), z = 4950 + i * 137 % 1700;
    const scale = 0.65 + i * 11 % 28 / 50;
    marker.position.set(x, snowHeight(x, z) + 6 * scale, z);
    marker.scale.setScalar(scale);
    marker.updateMatrix();
    trees.setMatrixAt(i, marker.matrix);
  }
  group.add(trees);
  return group;
}

function makeSnowHeightSampler(surfaces) {
  const patches = surfaces.map((mesh) => {
    const vertices = mesh.geometry.getAttribute("position");
    const normals = mesh.geometry.getAttribute("normal");
    const colors = mesh.geometry.getAttribute("color"), packed = mesh.geometry.getAttribute("alpinePacked");
    const from = vertices.getZ(0), to = vertices.getZ(vertices.count - 1);
    const across = mesh.userData.snowColumns;
    return { vertices, normals, colors, packed, indices: mesh.userData.samplingIndex ?? mesh.geometry.index, from, to, across, rows: vertices.count / (across + 1) - 1 };
  });
  const summitColor = new Color2('#f5f8fb');
  return function height(x, z, surface) {
    if (Math.abs(x) > halfWidth) return null;
    if (z >= terrainStartZ && z <= 14) {
      if (surface) {
        summitColor.toArray(surface);
        surface[3] = 0;
        surface[4] = 0;
        surface[5] = 1;
        surface[6] = 0;
      }
      return summitAltitude;
    }
    const patch = patches.find((p) => z >= p.from && z <= p.to);
    if (!patch) return null;
    const row = Math.min(patch.rows - 1, Math.floor((z - patch.from) / (patch.to - patch.from) * patch.rows));
    const column = Math.floor((x + halfWidth) / (2 * halfWidth) * patch.across);
    for (let cell = Math.max(0, column - 1); cell <= Math.min(patch.across - 1, column + 1); cell++) {
      const start = (row * patch.across + cell) * 6;
      for (let triangle = 0; triangle < 2; triangle++) {
        const ids = [0, 1, 2].map((k) => patch.indices.getX(start + triangle * 3 + k));
        const [a, b, c] = ids.map((i) => [patch.vertices.getX(i), patch.vertices.getZ(i), patch.vertices.getY(i)]);
        const denominator = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
        const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (z - c[1])) / denominator;
        const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (z - c[1])) / denominator;
        if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) {
          const w = 1 - u - v;
          if (surface) {
            for (let channel = 0; channel < 3; channel++) {
              surface[channel] = u * patch.colors.getComponent(ids[0], channel) + v * patch.colors.getComponent(ids[1], channel) + w * patch.colors.getComponent(ids[2], channel);
              surface[4 + channel] = u * patch.normals.getComponent(ids[0], channel) + v * patch.normals.getComponent(ids[1], channel) + w * patch.normals.getComponent(ids[2], channel);
            }
            surface[3] = u * patch.packed.getX(ids[0]) + v * patch.packed.getX(ids[1]) + w * patch.packed.getX(ids[2]);
          }
          return u * a[2] + v * b[2] + w * c[2];
        }
      }
    }
    return null;
  };
}
// two-wheel.ts
import { MathUtils as MathUtils6 } from 'three';
function bindTwoWheelHandling(world, bikes) {
  const runtime = world.humanoid;
  let generation = 0;
  world.onReset(() => { generation++; });
  onFixedEffects(world, ({ deltaSeconds: dt }) => {
    const simulation = runtime.simulation;
    const vehicle = simulation.actors.get('rider')?.vehicle;
    const id = vehicle?.spec.id;
    const mass = bikes.get(id);
    if (!mass || world.playerInputHeld) return;
    if (!vehicle?.grounded || vehicle.submerged) return;
    const { x: vx, z: vz } = vehicle.velocity;
    const speed = Math.hypot(vx, vz);
    if (speed < .5) return;
    const forwardX = Math.sin(vehicle.yaw), forwardZ = Math.cos(vehicle.yaw);
    const input = runtime.inspectControls().lastApplied?.input;
    const longitudinal = vx * forwardX + vz * forwardZ;
    const sideSpeed = vx * forwardZ - vz * forwardX;
    const steer = -(input?.steer ?? 0) * MathUtils6.smoothstep(longitudinal, 5, 11);
    const lateralAcceleration = MathUtils6.clamp(steer * 2.6 - sideSpeed * 1.4, -4, 4);
    const lateral = mass * lateralAcceleration * dt;
    const revision = generation;
    queueMicrotask(() => {
      if (generation !== revision || runtime.simulation !== simulation || world.playerInputHeld) return;
      runtime.command({
        type: 'vehicle.apply-impulse', instanceId: id,
        impulseNewtonSecondsXYZ: [forwardZ * lateral, 0, -forwardX * lateral],
      });
    });
  });
}

// config/camera.json
var camera_default = {
  activation: "immediate",
  binding: {
    mountTarget: "vehicle",
    subjectOverrides: {
      rider: {
        views: {
          "first-person": {
            presetId: "humanoid.first-person"
          },
          shoulder: {
            presetId: "humanoid.shoulder"
          },
          "third-person": {
            presetId: "humanoid.third-person"
          }
        }
      },
      snowboard: {
        views: {
          shoulder: {
            overrides: {
              orientation: {
                referenceFrame: "subject-up",
                turnFollow: {
                  mode: "always"
                },
                upHalfLifeSeconds: 0.16
              },
              position: {
                anchor: {
                  kind: "shoulder-eye"
                },
                distanceMeters: 3.1,
                anchorOffset: {
                  offsetMetersXYZ: [
                    0.48,
                    0.1,
                    0
                  ],
                  space: "orbit"
                }
              },
              lens: {
                farMeters: 16e3,
                verticalFovDegrees: 66
              }
            }
          },
          "first-person": {
            overrides: {
              orientation: {
                referenceFrame: "subject-heading",
                rollInheritanceRatio: 0,
                initialPitchRadians: 0.61
              },
              lens: {
                farMeters: 16e3,
                verticalFovDegrees: 86,
                nearMeters: 0.065
              },
              position: {
                anchorOffset: {
                  offsetMetersXYZ: [
                    0,
                    0,
                    0.52
                  ],
                  space: "heading"
                }
              }
            }
          }
        }
      },
      skis: {
        views: {
          shoulder: {
            overrides: {
              orientation: {
                referenceFrame: "subject-up",
                turnFollow: {
                  mode: "always"
                },
                upHalfLifeSeconds: 0.16
              },
              position: {
                anchor: {
                  kind: "shoulder-eye"
                },
                distanceMeters: 3.1,
                anchorOffset: {
                  offsetMetersXYZ: [
                    0.48,
                    0.1,
                    0
                  ],
                  space: "orbit"
                }
              },
              lens: {
                farMeters: 16e3,
                verticalFovDegrees: 66
              }
            }
          },
          "first-person": {
            overrides: {
              orientation: {
                referenceFrame: "subject-heading",
                rollInheritanceRatio: 0,
                initialPitchRadians: 0.6
              },
              lens: {
                farMeters: 16e3,
                verticalFovDegrees: 86,
                nearMeters: 0.065
              },
              position: {
                anchorOffset: {
                  offsetMetersXYZ: [
                    0,
                    0,
                    0.35
                  ],
                  space: "heading"
                }
              }
            }
          }
        }
      },
      snowskate: {
        views: {
          shoulder: {
            overrides: {
              orientation: {
                referenceFrame: "subject-up",
                turnFollow: {
                  mode: "always"
                },
                upHalfLifeSeconds: 0.16
              },
              position: {
                anchor: {
                  kind: "shoulder-eye"
                },
                distanceMeters: 3.1,
                anchorOffset: {
                  offsetMetersXYZ: [
                    0.48,
                    0.1,
                    0
                  ],
                  space: "orbit"
                }
              },
              lens: {
                farMeters: 16e3,
                verticalFovDegrees: 66
              }
            }
          },
          "first-person": {
            overrides: {
              orientation: {
                referenceFrame: "subject-heading",
                rollInheritanceRatio: 0,
                initialPitchRadians: 0.66
              },
              lens: {
                farMeters: 16e3,
                verticalFovDegrees: 88,
                nearMeters: 0.065
              },
              position: {
                anchorOffset: {
                  offsetMetersXYZ: [
                    0,
                    0,
                    0.54
                  ],
                  space: "heading"
                }
              }
            }
          }
        }
      },
      snowmobile: {
        views: {
          shoulder: {
            overrides: {
              orientation: {
                referenceFrame: "subject-up",
                turnFollow: {
                  mode: "always"
                },
                upHalfLifeSeconds: 0.16
              },
              position: {
                anchor: {
                  kind: "shoulder-eye"
                },
                distanceMeters: 3.1,
                anchorOffset: {
                  offsetMetersXYZ: [
                    0.48,
                    0.1,
                    0
                  ],
                  space: "orbit"
                }
              },
              lens: {
                farMeters: 16e3,
                verticalFovDegrees: 66
              }
            }
          },
          "first-person": {
            overrides: {
              orientation: {
                referenceFrame: "subject-heading",
                rollInheritanceRatio: 0,
                initialPitchRadians: 0.47
              },
              lens: {
                farMeters: 16e3,
                verticalFovDegrees: 80,
                nearMeters: 0.065
              },
              position: {
                anchorOffset: {
                  offsetMetersXYZ: [
                    0,
                    0,
                    0.16
                  ],
                  space: "heading"
                }
              }
            }
          }
        }
      },
      hoverboard: {
        views: {
          shoulder: {
            overrides: {
              orientation: {
                referenceFrame: "subject-up",
                turnFollow: {
                  mode: "always"
                },
                upHalfLifeSeconds: 0.16
              },
              position: {
                anchor: {
                  kind: "shoulder-eye"
                },
                distanceMeters: 3.1,
                anchorOffset: {
                  offsetMetersXYZ: [
                    0.48,
                    0.1,
                    0
                  ],
                  space: "orbit"
                }
              },
              lens: {
                farMeters: 16e3,
                verticalFovDegrees: 66
              }
            }
          },
          "first-person": {
            overrides: {
              orientation: {
                referenceFrame: "subject-heading",
                rollInheritanceRatio: 0,
                initialPitchRadians: 0.64
              },
              lens: {
                farMeters: 16e3,
                verticalFovDegrees: 88,
                nearMeters: 0.065
              },
              position: {
                anchorOffset: {
                  offsetMetersXYZ: [
                    0,
                    0,
                    0.5
                  ],
                  space: "heading"
                }
              }
            }
          }
        }
      },
      capra: {
        views: {
          shoulder: {
            overrides: {
              orientation: {
                referenceFrame: "subject-up",
                turnFollow: {
                  mode: "always"
                },
                upHalfLifeSeconds: 0.16
              },
              position: {
                anchor: {
                  kind: "shoulder-eye"
                },
                distanceMeters: 3.1,
                anchorOffset: {
                  offsetMetersXYZ: [
                    0.48,
                    0.1,
                    0
                  ],
                  space: "orbit"
                }
              },
              lens: {
                farMeters: 16e3,
                verticalFovDegrees: 66
              }
            }
          },
          "first-person": {
            overrides: {
              orientation: {
                referenceFrame: "subject-heading",
                rollInheritanceRatio: 0,
                initialPitchRadians: 0.51
              },
              lens: {
                farMeters: 16e3,
                verticalFovDegrees: 84,
                nearMeters: 0.065
              },
              position: {
                anchorOffset: {
                  offsetMetersXYZ: [
                    0,
                    -0.15,
                    0.72
                  ],
                  space: "heading"
                }
              }
            }
          }
        }
      },
      dirtbike: {
        views: {
          shoulder: {
            overrides: {
              orientation: {
                referenceFrame: "subject-up",
                turnFollow: {
                  mode: "always"
                },
                upHalfLifeSeconds: 0.16
              },
              position: {
                anchor: {
                  kind: "shoulder-eye"
                },
                distanceMeters: 3.1,
                anchorOffset: {
                  offsetMetersXYZ: [
                    0.48,
                    0.1,
                    0
                  ],
                  space: "orbit"
                }
              },
              lens: {
                farMeters: 16e3,
                verticalFovDegrees: 66
              }
            }
          },
          "first-person": {
            overrides: {
              orientation: {
                referenceFrame: "subject-heading",
                rollInheritanceRatio: 0,
                initialPitchRadians: 0.51
              },
              lens: {
                farMeters: 16e3,
                verticalFovDegrees: 84,
                nearMeters: 0.065
              },
              position: {
                anchorOffset: {
                  offsetMetersXYZ: [
                    0,
                    -0.15,
                    0.72
                  ],
                  space: "heading"
                }
              }
            }
          }
        }
      },
      rocketwing: {
        views: {
          "first-person": {
            overrides: {
              position: {
                anchor: {
                  kind: "eye"
                },
                anchorOffset: {
                  space: "heading",
                  offsetMetersXYZ: [
                    0,
                    -0.5,
                    -0.65
                  ]
                }
              },
              orientation: {
                referenceFrame: "subject-heading",
                rollInheritanceRatio: 0.3,
                initialPitchRadians: 0.34
              },
              lens: {
                farMeters: 16e3,
                nearMeters: 0.045,
                verticalFovDegrees: 88
              }
            }
          },
          shoulder: {
            overrides: {
              position: {
                anchor: {
                  kind: "shoulder-eye"
                },
                anchorOffset: {
                  space: "heading",
                  offsetMetersXYZ: [
                    0.55,
                    0.7,
                    0
                  ]
                },
                distanceMeters: 3.4
              },
              orientation: {
                referenceFrame: "subject-up",
                turnFollow: {
                  mode: "always"
                },
                upHalfLifeSeconds: 0.16
              },
              lens: {
                farMeters: 16e3,
                verticalFovDegrees: 72
              },
              zoom: {
                range: {
                  kind: "unbounded"
                }
              }
            }
          }
        }
      }
    },
    targetEntityId: "rider"
  },
  defaultViewId: "third-person",
  input: {
    cycleViewIds: [
      "third-person",
      "shoulder",
      "first-person"
    ],
    orbitPitchRateRadiansPerSecond: 1,
    orbitRateRadiansPerSecond: 1.2
  },
  kind: "world-camera",
  presets: {
    "humanoid.first-person": {
      kind: "first-person",
      values: {
        constraints: {
          collision: {
            enabled: false
          }
        },
        lens: {
          nearMeters: 0.055,
          verticalFovDegrees: 72,
          farMeters: 16e3
        },
        orientation: {
          pitchLimitsRadians: {
            kind: "bounded",
            maximumRadians: 1.4,
            minimumRadians: -1.4835298641951802
          },
          recenter: {
            enabled: false
          },
          rollInheritanceRatio: 0,
          turnFollow: {
            mode: "moving",
            yawHalfLifeSeconds: 0.09
          }
        },
        position: {
          anchorHalfLifeSeconds: 0,
          armHalfLifeSeconds: 0,
          subjectTranslationHalfLifeSeconds: 0
        }
      }
    },
    "humanoid.shoulder": {
      kind: "shoulder",
      values: {
        constraints: {
          collision: {
            armClearanceMeters: 0.025
          },
          recovery: {
            halfLifeSeconds: 0.13862943611198905,
            speedLimit: {
              kind: "unlimited"
            }
          }
        },
        effects: {
          speedDistance: {
            enabled: true,
            extendHalfLifeSeconds: 0,
            fullEffectSpeedMetersPerSecond: 5.8,
            maximumOffsetMeters: 0.3,
            retractHalfLifeSeconds: 0
          },
          speedFov: {
            enabled: true,
            fullEffectSpeedMetersPerSecond: 5.8,
            halfLifeSeconds: 0.13862943611198905,
            maximumOffsetDegrees: 4
          }
        },
        lens: {
          nearMeters: 0.08,
          farMeters: 16e3,
          verticalFovDegrees: 66
        },
        orientation: {
          initialPitchRadians: 0.23,
          pitchLimitsRadians: {
            kind: "bounded",
            maximumRadians: 1.05,
            minimumRadians: -1.4835298641951802
          },
          recenter: {
            enabled: false
          },
          turnFollow: {
            mode: "never"
          },
          upHalfLifeSeconds: 0.15
        },
        position: {
          anchor: {
            kind: "shoulder-eye"
          },
          anchorHalfLifeSeconds: 0.09902102579427789,
          anchorOffset: {
            offsetMetersXYZ: [
              0.48,
              0.08,
              0
            ],
            space: "orbit"
          },
          armHalfLifeSeconds: 0.075,
          subjectTranslationHalfLifeSeconds: 0.075,
          distanceMeters: 2.6
        },
        subjectFade: {
          enabled: true,
          endDistanceMeters: 0.75,
          startDistanceMeters: 1.2
        },
        zoom: {
          halfLifeSeconds: 0
        }
      }
    },
    "humanoid.third-person": {
      kind: "third-person",
      values: {
        constraints: {
          collision: {
            armClearanceMeters: 0.04,
            pivotClearanceMeters: 0.02
          },
          recovery: {
            halfLifeSeconds: 0.13862943611198905,
            speedLimit: {
              kind: "unlimited"
            }
          }
        },
        lens: {
          nearMeters: 0.08,
          verticalFovDegrees: 63,
          farMeters: 16e3
        },
        orientation: {
          initialPitchRadians: 0.35,
          pitchLimitsRadians: {
            kind: "bounded",
            maximumRadians: 1.1,
            minimumRadians: -1.4835298641951802
          },
          recenter: {
            enabled: false
          },
          turnFollow: {
            mode: "moving"
          }
        },
        position: {
          anchor: {
            kind: "follow-pivot"
          },
          anchorHalfLifeSeconds: 0.09902102579427789,
          armHalfLifeSeconds: 0,
          distanceMeters: 7.6,
          subjectTranslationHalfLifeSeconds: 0.08
        },
        subjectFade: {
          enabled: true,
          endDistanceMeters: 0.75,
          startDistanceMeters: 1.2
        },
        zoom: {
          halfLifeSeconds: 0,
          range: {
            kind: "bounded",
            maximumDistanceMeters: 12,
            minimumDistanceMeters: 3.2
          }
        }
      }
    }
  },
  schemaVersion: 1,
  views: {
    "first-person": {
      kind: "first-person"
    },
    shoulder: {
      kind: "shoulder"
    },
    "third-person": {
      kind: "third-person",
      opening: {
        fovDegrees: 60,
        lookAtWorldMetersXYZ: [
          0.35,
          -29,
          57
        ],
        positionWorldMetersXYZ: [
          -1,
          13,
          -9
        ]
      },
      overrides: {
        framing: {
          kind: "preserve-opening"
        },
        orientation: {
          pitchLimitsRadians: {
            kind: "unbounded"
          }
        },
        zoom: {
          range: {
            kind: "unbounded"
          }
        }
      }
    }
  },
  transition: {
    durationSeconds: 0.19
  }
};

// main.ts
import { bindModelContext } from "@worldkit/creator-host/model-context";
var equipment = [
  { id: "snowboard", label: "\u5355\u677F", spawn: [-3.6, 0.03, 4] },
  { id: "skis", label: "\u53CC\u677F", spawn: [3.6, 0.03, 4] },
  { id: "snowskate", label: "\u96EA\u5730\u6ED1\u677F", spawn: [7.7, 0.03, 8] },
  { id: "snowmobile", label: "\u96EA\u5730\u6469\u6258", spawn: [-7.7, 0.06, 8] },
  { id: "hoverboard", label: "\u60AC\u6D6E\u677F", spawn: [0, 0.06, 10.9] },
  { id: "capra", label: "Capra \u5C71\u5730\u8F66", spawn: [-13.4, 0.05, 6.3] },
  { id: "dirtbike", label: "\u8D8A\u91CE\u6469\u6258", spawn: [11.8, 0.06, 11.7] },
  { id: "rocketwing", label: "\u706B\u7BAD\u7FFC", spawn: [18, 0.1, 5] }
];
var equipmentIds = equipment.map((item) => item.id);
var equipmentLabels = new Map(equipment.map((item) => [item.id, item.label]));
var riderId = "rider";
var region = "alpine-slope";
var scene = new Scene();
scene.background = new Color3("#a0bfd9");
scene.add(new AmbientLight("#dceaff", 1.45));
var sun = new DirectionalLight2("#fff4e8", 2);
sun.position.set(-135, 160, -36);
scene.add(sun);
var canvas = document.createElement("canvas");
var layoutStyle = document.createElement("style");
layoutStyle.textContent = "body{background:#000}canvas{border-radius:0}";
document.head.append(layoutStyle);
function sizeGameFrame() {
  canvas.style.cssText = "position:absolute;display:block;inset:0;width:100%;height:100%";
}
sizeGameFrame();
window.addEventListener("resize", sizeGameFrame);
document.body.append(canvas);
var pageOptions = new URLSearchParams(location.search);
var campTake = pageOptions.get('take') === filmLayout.campTake.id ? filmLayout.campTake.skiStart : null;
var runStarts = new Map([['descent', freeSkiStart], ['lake', lakeSkiStart]]);
var runEntry = campTake ? null : runStarts.get(pageOptions.get('start')) ?? null;
var glacierArrival = !campTake && pageOptions.get('start') === 'glacier' ? [157, 2093] : null;
var riderSpawn = campTake ? [campTake[0] - 1.25, campTake[1] - .25] : runEntry
  ? [runEntry.x - Math.cos(runEntry.yaw) * 1.28, runEntry.z + Math.sin(runEntry.yaw) * 1.28] : glacierArrival ?? [0, 4];
var map = {
  id: "alpine-switchback",
  name: "Z \u5B57\u96EA\u810A",
  description: "\u540C\u4E00\u7247\u96EA\u5C71\u4E0A\u7684\u538B\u96EA\u9053\u548C\u5F00\u653E\u96EA\u5761",
  bounds: { min: [-1000, 1030, -220], max: [1000, 4200, runoutZ + 80] },
  boundaryProtection: false,
  boxes: [
    { id: "summit-snow", position: [0, summitAltitude - 0.5, -83], size: [2 * halfWidth, 1, 194], color: "#e7eff5", surface: "grip" }
  ],
  water: [],
  regions: [{ id: region, name: "\u96EA\u5C71", description: "\u5F00\u653E\u6ED1\u884C\u533A\u57DF", center: [0, 2100, runoutZ / 2], size: [2 * halfWidth, runoutZ + 50], color: "#e7eff5", modes: ["ski", "sled", "hover", "motorcycle", "plane"] }],
  spawns: [],
  playerSpawn: [riderSpawn[0], (glacierArrival ? glacierFloor(...riderSpawn) : snowHeight(...riderSpawn)) + .045, riderSpawn[1]]
};
var world = await createHumanoidWorld({
  scene,
  canvas,
  camera: new PerspectiveCamera2(62, 1, 0.08, 16e3),
  navigation: false,
  shadows: { enabled: true, type: 'pcf', mapSizePixels: campTake ? 4096 : 2048, coverageMeters: 176, nearMeters: 0.5, farMeters: 450, normalBiasMeters: 0.025 },
  map,
  characterId: riderId,
  characterAssetSlot: riderId,
  characterFacingYawRadians: runEntry?.yaw ?? (glacierArrival ? .43 : Math.PI),
  assets: { manifestUrl: "./world-assets.json", preload: "none" }
});
var riderAppearance = await installRiderAppearance(world, new GLTFLoader());
var snowfield = makeSnowfield();
// Keep a fine seam at the valley floor and spread the rows as they recede into the distance.
var distantSnow = snowfieldSection(runoutZ, 7300, 184, snowfield[0].visible.userData.snowColumns, snowfield[0].visible.material, 1.65);
distantSnow.userData.castPresentationShadow = false;
distantSnow.userData.receivePresentationShadow = false;
stitchSnowfieldNormals([...snowfield.map(({ visible }) => visible), distantSnow]);
snowfield.forEach(({ collision, visible }, index) => {
  world.addEntity({ id: "open-snowfield-" + index, role: "terrain", object: collision, physics: {
    kind: "fixed",
    shape: "trimesh",
    frictionRatio: 0.59,
    restitutionRatio: 0
  } });
  partitionVisibleSnow(world, visible);
  world.addEntity({ id: "visible-snowfield-" + index, role: "decoration", object: visible });
});
world.addEntity({ id: "distant-valley-snow", role: "decoration", object: distantSnow });
var renderedSnowHeight = makeSnowHeightSampler(snowfield.map((section) => section.visible));
riderAppearance.setGroundSampler(renderedSnowHeight);
var snowFieldContacts = createSnowContactField(world, renderedSnowHeight, new Set(snowfield.map(section => section.visible.material)));
installSnowDetails(world, renderedSnowHeight);
// Race gates are omitted from the animation set.
// The film layout owns vegetation and landmarks.
makeMountainFlanks().forEach((object, index) => {
  world.addEntity({ id: "mountain-view-" + index, role: "decoration", object });
});
var filmEnvironment = installFilmEnvironment(world, snowHeight, renderedSnowHeight, uncutSnowHeight);
filmEnvironment.root.userData.counts.npcs = installAmbientFigures(world, riderAppearance.cloneReferenceFigure, renderedSnowHeight);
var winterFeatures = installWinterFeatures(world, winterGrade, renderedSnowHeight, glacierFloor);
var summitSnow = new Mesh4(new BoxGeometry2(2 * halfWidth, 1, 14 - terrainStartZ), snowfield[0].visible.material);
var summitVertices = summitSnow.geometry.getAttribute('position').count;
var summitColors = new Float32Array(summitVertices * 3);
var summitTint = new Color3('#f5f8fb');
for (let i = 0; i < summitVertices; i++) summitTint.toArray(summitColors, i * 3);
summitSnow.geometry.setAttribute('color', new Float32BufferAttribute2(summitColors, 3));
summitSnow.geometry.setAttribute('alpinePacked', new Float32BufferAttribute2(new Float32Array(summitVertices), 1));
summitSnow.userData.castPresentationShadow = false;
summitSnow.position.set(0, summitAltitude - 0.5, (terrainStartZ + 14) / 2);
world.addEntity({ id: "summit-surface", role: "decoration", object: summitSnow });
var startMark = new Mesh4(new BoxGeometry2(18, 0.035, 0.75), new MeshLambertMaterial2({ color: "#467eab" }));
startMark.position.set(0, summitAltitude + 0.022, 9.5);
// The race start stripe is omitted from the animation set.
var bikePhysics = /* @__PURE__ */ new Map();
var vehicleVisuals = [];
for (const item of equipment) {
  const stagedSkis = item.id === 'skis' && (campTake || runEntry && [runEntry.x, runEntry.z]);
  const position = stagedSkis
    ? [stagedSkis[0], (renderedSnowHeight(...stagedSkis) ?? summitAltitude) + (runEntry ? .32 : .03), stagedSkis[1]]
    : [item.spawn[0], summitAltitude + item.spawn[1], item.spawn[2]];
  const instance = await world.createAssetVehicle({
    assetSlot: item.id, instanceId: item.id, positionWorldMetersXYZ: position, facingYawRadians: stagedSkis && runEntry ? runEntry.yaw : 0,
  });
  vehicleVisuals.push(instance);
  if (item.id !== "capra" && item.id !== "dirtbike") continue;
  const wheels = instance.spec.wheelPhysics;
  if (!wheels) throw Error("Two-wheel vehicle requires native wheel physics");
  bikePhysics.set(item.id, wheels.mass);
}
var mountMotion = installMountMotion(world, vehicleVisuals, riderAppearance);
world.onDispose(() => mountMotion.dispose());
bindTwoWheelHandling(world, bikePhysics);
bindFlightPitch(world);
bindGroundSpeed(world);
const turnOnImpact = installLandingAssist(world, (x, z, y) => {
  const surface = renderedSnowHeight(x, z);
  if (surface !== null && y < surface - 1.4 && nearIcePass(x, z)) {
    const cave = glacierFloor(x, z);
    if (y >= cave - .2) return cave;
  }
  return surface;
});
var movement = world.humanoid;
var steeringScale = {
  rocketwing: 1,
  snowboard: 1.36,
  skis: 1.38,
  snowskate: 1.4,
  snowmobile: 1.24,
  hoverboard: 1.26,
  capra: 1.40,
  dirtbike: 1.42
};
movement.applyProfile({ vehicles: Object.fromEntries(equipmentIds.filter((id) => id !== "rocketwing").map((id) => {
  const { steer, steeringResponse, steeringReturn, grip, dragQuadratic, pitchResponse, rollResponse } = movement.inspectMovementConfiguration(id).base;
  const bike = bikePhysics.has(id);
  const snowRunner = id === "snowboard" || id === "skis" || id === "snowskate";
  return [id, {
    reverseSpeed: reverseSpeed[id] ?? 0,
    steer: steer * steeringScale[id],
    steeringResponse: steeringResponse * (bike ? 2 : 1.45),
    steeringReturn: steeringReturn * (bike ? 1.65 : 1.32),
    grip: snowRunner ? grip * 1.12 : grip,
    dragQuadratic: snowRunner ? dragQuadratic * 1.16 : dragQuadratic,
    pitchResponse: snowRunner ? pitchResponse * 1.18 : pitchResponse,
    rollResponse: snowRunner ? rollResponse * 1.14 : rollResponse
  }];
})) });
var chase = camera_default.views["third-person"];
// Eye heights and longitudinal offsets are measured from each ride's root in meters.
// Frame the real handlebars, hood or board tips in the lower part of the view.
const rideViews = {
  skis: [1.66, -.48, .47, 78],
  snowboard: [1.63, -.50, .56, 83],
  snowskate: [1.68, -.49, .57, 83],
  snowmobile: [1.46, -.06, .44, 78],
  capra: [1.67, -.25, .43, 79],
  dirtbike: [1.75, -.25, .43, 79],
  hoverboard: [1.63, -.52, .58, 82],
  rocketwing: [1.63, -.72, .20, 88],
};
for (const [id, [height, forwardOffset, pitch, fov]] of Object.entries(rideViews)) {
  const views = camera_default.binding.subjectOverrides[id].views;
  const first = views['first-person'].overrides;
  Object.assign(first.position, {
    anchor: { kind: 'eye' },
    anchorOffset: { offsetMetersXYZ: [0, 0, -forwardOffset], space: 'heading' },
    anchorHalfLifeSeconds: .08,
    subjectTranslationHalfLifeSeconds: .065,
  });
  Object.assign(first.orientation, {
    initialPitchRadians: pitch,
    rollInheritanceRatio: 0,
    recenter: { enabled: true, delaySeconds: .40,
      pitch: { targetSource: 'subject', targetRadians: pitch, halfLifeSeconds: .12 } },
  });
  Object.assign(first.lens, { verticalFovDegrees: fov, nearMeters: .045 });

  if (id === 'skis') continue;
  const shoulder = views.shoulder.overrides;
  shoulder.orientation.referenceFrame = 'subject-heading';
  Object.assign(shoulder.position, {
    anchor: { kind: id === 'rocketwing' ? 'shoulder-eye' : 'eye' },
    anchorOffset: { offsetMetersXYZ: [-.46, .14, -.07], space: 'heading' },
    anchorHalfLifeSeconds: .11,
    subjectTranslationHalfLifeSeconds: .078,
    armHalfLifeSeconds: .11,
  });
  views['third-person'] = { overrides: { position: {
    anchor: { kind: 'origin' },
    anchorOffset: { offsetMetersXYZ: [0, height * .76, 0], space: 'heading' },
    anchorHalfLifeSeconds: .11,
    subjectTranslationHalfLifeSeconds: .083,
    armHalfLifeSeconds: .10,
  } } };
}
// Supply the calibrated eye through the native subject sampler. The camera's
// fixed and interpolated poses then use the same anchor, including on a cut.
const cameraSource = world.engine.cameraSubjects.nativeSource;
const sampleCamera = cameraSource.sampleCamera;
const vehicleEyeOrientation = new Quaternion2();
const vehicleEyeOffset = new Vector38();
const vehicleViewForward = new Vector38();
const cameraTransitionRiderPos = new Vector38();
const cameraTransitionVehPos = new Vector38();
let instantCamBridge = null;
mountMotion.onInstantTransition(({ entering, vehicleId, fromPosition }) => {
  const sim = world.humanoid.simulation;
  const actor = sim.actors.get(riderId);
  if (!actor) return;
  const toPos = entering && actor.vehicle ? actor.vehicle.position : actor.player.position;
  const riderPivotH = actor.controller.capsuleHeight * .655;
  const vehH = vehicleId && rideViews[vehicleId] ? (vehicleId === 'skis' ? 1.25 : rideViews[vehicleId][0] * .76) : riderPivotH;
  const fromAnchorY = fromPosition.y + (entering ? riderPivotH : vehH);
  const toAnchorY = toPos.y + (entering ? vehH : riderPivotH);
  instantCamBridge = {
    targetSubjectId: entering ? vehicleId : riderId,
    startTime: sim.time,
    totalSeconds: .36,
    dx: fromPosition.x - toPos.x,
    dy: fromAnchorY - toAnchorY,
    dz: fromPosition.z - toPos.z,
  };
});
function shiftTuple(tuple, dx, dy, dz) {
  return tuple ? [tuple[0] + dx, tuple[1] + dy, tuple[2] + dz] : undefined;
}
function lerpTuple(a, b, t) {
  return [
    MathUtils5.lerp(a[0], b[0], t),
    MathUtils5.lerp(a[1], b[1], t),
    MathUtils5.lerp(a[2], b[2], t),
  ];
}
function rideEyeAt([x, y, z], height, forward) {
  vehicleEyeOffset.set(0, height, forward).applyQuaternion(vehicleEyeOrientation);
  return [x + .9 * vehicleEyeOffset.x, y + MathUtils5.lerp(height, vehicleEyeOffset.y, .68), z + .9 * vehicleEyeOffset.z];
}
cameraSource.sampleCamera = function (binding, generation, display = false, ...rest) {
  let subject = sampleCamera.call(this, binding, generation, display, ...rest);
  if (!subject) return subject;
  if (Object.hasOwn(rideViews, subject.id) &&
      (binding.targetEntityId === riderId || binding.targetEntityId === subject.id)) {
    const position = subject.positionWorldMetersXYZ;
    let [height, , viewPitch] = rideViews[subject.id];
    let forward = 0;
    let shoulderEye;
    vehicleEyeOrientation.fromArray(subject.geometryQuaternionWorldXYZW);
    const grade = -Math.asin(MathUtils5.clamp(vehicleViewForward.set(0, 0, 1).applyQuaternion(vehicleEyeOrientation).y, -1, 1));
    if (subject.id === 'rocketwing') {
      const wing = world.humanoid.simulation.actors.get(riderId)?.vehicle;
      const wear = wing?.motion.aircraft?.wearable;
      const flight = wear?.hadFlight && wing.grounded ? 1 - MathUtils5.smoothstep(wear.landingSeconds, 0, .55)
        : MathUtils5.smoothstep(wear?.airborneSeconds ?? 0, .04, .43);
      shoulderEye = rideEyeAt(position, height - .56 * flight, .52 * flight);
      // Use the top of the harness for a clear sightline over the deployed wings.
      height += MathUtils5.lerp(.20, .10, flight);
      forward = .47 * flight;
      viewPitch += MathUtils5.clamp(grade * .34, -.16, .17) + .10 * flight;
    } else {
      viewPitch += MathUtils5.clamp(grade * .93, -.24, .49);
    }
    subject = { ...subject, eyeWorldMetersXYZ: rideEyeAt(position, height, forward),
      ...(shoulderEye ? { shoulderEyeWorldMetersXYZ: shoulderEye } : {}),
      preferredOrbitPitchRadians: viewPitch };
  }
  if (binding.targetEntityId === riderId) {
    const sim = world.humanoid.simulation;
    const actor = sim.actors.get(riderId);
    const nt = actor?.nativeMountTransition && !actor.nativeMountTransition.approach
      ? actor.nativeMountTransition
      : null;
    if (nt) {
      instantCamBridge = null;
      const u = MathUtils5.clamp(nt.elapsedSeconds / Math.max(1e-5, nt.durationSeconds), 0, 1);
      const riderPivotH = actor.controller.capsuleHeight * .655;
      const riderEyeH = Math.max(.18, actor.controller.capsuleHeight - .12);
      const riderShoulderH = Math.max(.25, actor.controller.capsuleHeight - .20);
      if (!nt.entering && subject.id === nt.vehicleId && Object.hasOwn(rideViews, subject.id)) {
        // Follow the dismounting rider smoothly so the final retarget to 'rider' has zero jump.
        const riderObj = world.humanoid.objects.get(riderId);
        if (display && riderObj) riderObj.getWorldPosition(cameraTransitionRiderPos);
        else cameraTransitionRiderPos.copy(actor.player.position);
        const vehAnchorH = subject.id === 'skis' ? 1.25 : rideViews[subject.id][0] * .76;
        const exitCamEnd = subject.id === 'snowskate' ? .22 : subject.id === 'hoverboard' ? .30 : .96;
        const w = MathUtils5.smoothstep(u, .04, exitCamEnd);
        const targetOrigin = [
          cameraTransitionRiderPos.x,
          cameraTransitionRiderPos.y + riderPivotH - vehAnchorH,
          cameraTransitionRiderPos.z,
        ];
        const targetEye = [cameraTransitionRiderPos.x, cameraTransitionRiderPos.y + riderEyeH, cameraTransitionRiderPos.z];
        const targetShoulder = [cameraTransitionRiderPos.x, cameraTransitionRiderPos.y + riderShoulderH, cameraTransitionRiderPos.z];
        const targetFrame = [cameraTransitionRiderPos.x, cameraTransitionRiderPos.y + riderPivotH, cameraTransitionRiderPos.z];
        subject = {
          ...subject,
          positionWorldMetersXYZ: lerpTuple(subject.positionWorldMetersXYZ, targetOrigin, w),
          framingTargetWorldMetersXYZ: lerpTuple(subject.framingTargetWorldMetersXYZ, targetFrame, w),
          ...(subject.eyeWorldMetersXYZ ? { eyeWorldMetersXYZ: lerpTuple(subject.eyeWorldMetersXYZ, targetEye, w) } : {}),
          ...(subject.shoulderEyeWorldMetersXYZ ? { shoulderEyeWorldMetersXYZ: lerpTuple(subject.shoulderEyeWorldMetersXYZ, targetShoulder, w) } : {}),
          ...(subject.followPivotWorldMetersXYZ ? { followPivotWorldMetersXYZ: lerpTuple(subject.followPivotWorldMetersXYZ, targetFrame, w) } : {}),
        };
      } else if (nt.entering && subject.id === riderId && Object.hasOwn(rideViews, nt.vehicleId)) {
        // Blend rider follow pivot onto target vehicle's anchor height so bike/sled mount completion doesn't snap vertically.
        const vehNative = sim.vehicles.find(v => v.spec.id === nt.vehicleId);
        const vehObj = world.humanoid.objects.get(nt.vehicleId);
        if (vehNative) {
          if (display && vehObj) vehObj.getWorldPosition(cameraTransitionVehPos);
          else cameraTransitionVehPos.copy(vehNative.position);
          const [vehHeight] = rideViews[nt.vehicleId];
          const vehAnchorH = nt.vehicleId === 'skis' ? 1.25 : vehHeight * .76;
          const enterCamStart = nt.vehicleId === 'snowskate' ? .82 : nt.vehicleId === 'hoverboard' ? .62 : .24;
          const w = MathUtils5.smoothstep(u, enterCamStart, .96);
          const targetPivot = [cameraTransitionVehPos.x, cameraTransitionVehPos.y + vehAnchorH, cameraTransitionVehPos.z];
          const targetOrigin = [cameraTransitionVehPos.x, cameraTransitionVehPos.y + vehAnchorH - riderPivotH, cameraTransitionVehPos.z];
          vehicleEyeOrientation.copy(display && vehObj ? vehObj.quaternion : vehNative.rotation);
          const targetEye = rideEyeAt(cameraTransitionVehPos.toArray(), vehHeight, 0);
          subject = {
            ...subject,
            positionWorldMetersXYZ: lerpTuple(subject.positionWorldMetersXYZ, targetOrigin, w),
            framingTargetWorldMetersXYZ: lerpTuple(subject.framingTargetWorldMetersXYZ, targetPivot, w),
            ...(subject.followPivotWorldMetersXYZ ? { followPivotWorldMetersXYZ: lerpTuple(subject.followPivotWorldMetersXYZ, targetPivot, w) } : {}),
            ...(subject.eyeWorldMetersXYZ ? { eyeWorldMetersXYZ: lerpTuple(subject.eyeWorldMetersXYZ, targetEye, w) } : {}),
            ...(subject.shoulderEyeWorldMetersXYZ ? { shoulderEyeWorldMetersXYZ: lerpTuple(subject.shoulderEyeWorldMetersXYZ, targetEye, w) } : {}),
          };
        }
      }
    } else if (instantCamBridge && actor && !actor.dragonTransition) {
      const elapsed = sim.time - instantCamBridge.startTime;
      if (elapsed >= 0 && elapsed < instantCamBridge.totalSeconds) {
        if (subject.id === instantCamBridge.targetSubjectId) {
          const remain = MathUtils5.clamp(1 - elapsed / Math.max(.05, instantCamBridge.totalSeconds), 0, 1);
          const decay = remain * remain * (3 - 2 * remain);
          const dx = instantCamBridge.dx * decay;
          const dy = instantCamBridge.dy * decay;
          const dz = instantCamBridge.dz * decay;
          subject = {
            ...subject,
            positionWorldMetersXYZ: shiftTuple(subject.positionWorldMetersXYZ, dx, dy, dz),
            framingTargetWorldMetersXYZ: shiftTuple(subject.framingTargetWorldMetersXYZ, dx, dy, dz),
            ...(subject.followPivotWorldMetersXYZ ? { followPivotWorldMetersXYZ: shiftTuple(subject.followPivotWorldMetersXYZ, dx, dy, dz) } : {}),
            ...(subject.eyeWorldMetersXYZ ? { eyeWorldMetersXYZ: shiftTuple(subject.eyeWorldMetersXYZ, dx, dy, dz) } : {}),
            ...(subject.shoulderEyeWorldMetersXYZ ? { shoulderEyeWorldMetersXYZ: shiftTuple(subject.shoulderEyeWorldMetersXYZ, dx, dy, dz) } : {}),
          };
        }
      } else {
        instantCamBridge = null;
      }
    } else if (instantCamBridge) {
      instantCamBridge = null;
    }
  }
  return subject;
};
world.onDispose(() => { cameraSource.sampleCamera = sampleCamera; });
var { positionWorldMetersXYZ, lookAtWorldMetersXYZ } = chase.opening;
if (glacierArrival) {
  const [x, z] = glacierArrival, y = glacierFloor(x, z) - summitAltitude;
  positionWorldMetersXYZ = [x - 2.8, y + 2.75, z - 6.3];
  lookAtWorldMetersXYZ = [x + 3.4, y + 1.22, z + 9.7];
}
world.setCameraFollow({ configuration: parseCameraDocument({
  ...camera_default,
  views: { ...camera_default.views, "third-person": { ...chase, opening: {
    ...chase.opening,
    positionWorldMetersXYZ: [positionWorldMetersXYZ[0], summitAltitude + positionWorldMetersXYZ[1], positionWorldMetersXYZ[2]],
    lookAtWorldMetersXYZ: [lookAtWorldMetersXYZ[0], summitAltitude + lookAtWorldMetersXYZ[1], lookAtWorldMetersXYZ[2]]
  } } }
}) });
var filmCamera = installFilmCameras(world, parseCameraDocument, snowHeight, winterGrade.lakeLevel, glacierFloor);
world.setCaptureTargets([riderId, "midmountain-film-set"]);
await bindModelContext(world);
var startTime = null;
var finishTime = null;
var sampleDue = 0;
function readEquipment(id) {
  return equipment.find((item) => item.id === id)?.id ?? null;
}
world.onReset(() => {
  startTime = null;
  finishTime = null;
  sampleDue = 0;
  instantCamBridge = null;
});
onFixedEffects(world, ({ commit }) => {
  if (commit.simulationTick < sampleDue) return;
  sampleDue = commit.simulationTick + 6;
  const simulation = world.humanoid.simulation;
  const vehicle = simulation.actors.get(riderId)?.vehicle;
  if (!vehicle) return;
  const id = vehicle.spec.id;
  if (world.inspectCamera().document?.binding.targetEntityId === id) {
    queueMicrotask(() => {
      const current = world.inspectCamera();
      if (current.document?.binding.targetEntityId !== id ||
          world.humanoid.simulation.actors.get(riderId)?.vehicle?.spec.id !== id) return;
      world.transitionFollowTarget(riderId, { durationSeconds: current.resolved?.kind === "first-person" ? 0 : 0.19 });
    });
  }
  const { z } = vehicle.position;
  if (startTime === null && z >= 10) startTime = simulation.time;
  if (startTime !== null && finishTime === null && z >= finishZ) {
    finishTime = simulation.time;
  }
});
var boarding = false;
function boardRange(id) {
  return id === "rocketwing" ? 4 : id === "snowmobile" ? 3.2 : 2.8;
}
function nearestEquipment() {
  const [x, y, z] = world.getEntityState(riderId).positionWorldMetersXYZ;
  return equipmentIds.map((id) => {
    const [vx, vy, vz] = world.getEntityState(id).positionWorldMetersXYZ;
    return { id, distance: Math.hypot(vx - x, vy - y, vz - z) };
  }).sort((a, b) => a.distance - b.distance)[0];
}
async function boardNearby() {
  if (boarding || world.playerInputHeld) return;
  const native = world.snapshot().humanoid;
  if (!native || native.mountedInstanceId || native.transition.kind) return;
  const nearest = nearestEquipment();
  if (!nearest || nearest.distance > boardRange(nearest.id)) return;
  boarding = true;
  try {
    const request = { actorId: riderId, instanceId: nearest.id };
    const entry = await world.execute({ type: "vehicle.enter", ...request });
    if (entry.status === "rejected" && entry.error.code === "VEHICLE_MOUNT_OBSTRUCTED") {
      const prepared = await world.execute({ type: "vehicle.approach", ...request });
      if (prepared.status !== "rejected") await world.execute({ type: "vehicle.enter", ...request });
    }
  } finally {
    boarding = false;
  }
}
var hudVisible = false;
var keyboard = new AbortController();
world.onDispose(() => {
  keyboard.abort();
  window.removeEventListener("resize", sizeGameFrame);
  layoutStyle.remove();
});
function terrainLightHeight(x, z) {
  if (Math.abs(x) <= halfWidth) return snowHeight(x, z);
  const side = Math.sign(x), cross = (Math.abs(x) - halfWidth) / 1350;
  return mountainHeight(side, cross, z) + mountainRelief(side, cross, z) + ridgeScarp(side, cross, z);
}
var presentation = createPresentation(world, sun, winterFeatures, filmEnvironment.campEffects, renderedSnowHeight, terrainLightHeight, !campTake);
presentation.changes.addEventListener('change', () => filmEnvironment.setLiftModelLod(presentation.profile.lod.model));
await presentation.select(selectedProfile);
var snowContacts = installSnowContacts(world, snowFieldContacts, renderedSnowHeight, winterGrade, riderAppearance.setLandingCompression);
snowContacts.bindPresentation(presentation);
var obstacleContacts = installObstacleContacts(world, filmEnvironment.obstacles, turnOnImpact, (tree, outward, strength) => {
  if (filmEnvironment.branchSnow.shed(tree, outward, strength)) snowContacts.shedTreeSnow(tree, outward, strength);
});
var vehicleGrounding = installSnowVehicleGrounding(world, vehicleVisuals, snowContacts);
presentation.changes.addEventListener('change', filmCamera.refreshLighting);
presentation.changes.addEventListener('change', filmEnvironment.refreshForest);
await world.start();
var openingShot = pageOptions.get('shot') ?? (runEntry || glacierArrival ? 'follow' : null);
if (!campTake && openingShot === 'follow') {
  const view = pageOptions.get('view');
  if (['third-person', 'shoulder', 'first-person'].includes(view)) filmCamera.follow.select(view);
} else {
  const known = openingShot === 'free' || filmCamera.shots.some(({ id }) => id === openingShot);
  filmCamera.select(known ? openingShot : filmLayout.openingShot);
}
window.__ALPINE_FILM__ = {
  layout: filmLayout, camera: filmCamera, counts: filmEnvironment.root.userData.counts, presentation, snowContacts,
  groundHeight: renderedSnowHeight, glacierFloor, riderAppearance, vehicleGrounding, obstacleContacts,
  branchSnow: filmEnvironment.branchSnow, setTreeSightline: filmEnvironment.setTreeSightline,
};
window.addEventListener("keydown", (event) => {
  if (filmCamera.activeShot === 'take' || event.repeat || event.defaultPrevented || world.playerInputHeld) return;
  if (event.target instanceof HTMLElement && event.target.closest("input,textarea,select,button,[contenteditable]")) return;
  if (event.code === "KeyF") {
    const native = world.snapshot().humanoid;
    const nearest = !native?.mountedInstanceId && !native?.transition.kind ? nearestEquipment() : null;
    if (nearest && nearest.distance <= boardRange(nearest.id)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      void boardNearby().catch(console.error);
    }
  }
  if (event.code === "KeyR") {
    event.preventDefault();
    world.reset();
  }
}, { capture: true, signal: keyboard.signal });
Object.assign(window, { __WORLDKIT_STREAM_WORLD__: {
  world,
  readUiState: () => {
    const native = world.snapshot().humanoid;
    const equipment2 = readEquipment(native?.mountedInstanceId);
    const vehicleSpeed = native?.vehicles.find((vehicle) => vehicle.instanceId === equipment2)?.speedMetersPerSecond ?? 0;
    const controls = equipment2 ? world.getControlHints().controls.slice(0, 5).map((row) => row.join(" ")).join(" \xB7 ") : "";
    const elapsed = startTime === null ? 0 : (finishTime ?? native?.timeSeconds ?? startTime) - startTime;
    const entity = world.getEntityState(equipment2 ?? riderId);
    const speed = equipment2 ? vehicleSpeed : Math.hypot(...entity.motion?.velocityWorldMetersPerSecondXYZ ?? [0, 0, 0]);
    const nearest = !equipment2 ? nearestEquipment() : null;
    const canBoard = !boarding && !native?.transition.kind && !!nearest && nearest.distance <= boardRange(nearest.id);
    const motion = entity.motion;
    const phase = equipment2 ? motion?.isGrounded === false ? "\u817E\u7A7A" : "\u8D34\u5730" : "\u5F92\u6B65";
    return {
      canBoard,
      nearbyLabel: nearest ? equipmentLabels.get(nearest.id) ?? "" : "",
      nearbyDistance: nearest ? Math.round(nearest.distance * 10) / 10 : 0,
      phase,
      viewLabel: { "third-person": "\u8FFD\u5C3E", "shoulder": "\u80A9\u8D8A", "first-person": "\u7B2C\u4E00\u4EBA\u79F0" }[world.snapshot().camera.viewId ?? ""] ?? "\u8DDF\u968F",
      hudVisible,
      equipment: equipment2 ?? "",
      equipmentLabel: equipment2 ? equipmentLabels.get(equipment2) ?? "" : "",
      altitude: Math.round(world.getEntityState(equipment2 ?? riderId).positionWorldMetersXYZ[1]),
      speed: Math.round(Math.abs(speed) * 3.6),
      seconds: Math.round(Math.max(0, elapsed) * 10) / 10,
      finished: finishTime !== null,
      controls: equipment2 && equipment2 !== "rocketwing"
        ? "W 加速 / S " + (reverseSpeed[equipment2] ? "刹车，停稳后倒车" : "减速至停") + " · " + controls.split(" · ").slice(1).join(" · ")
        : controls
    };
  },
  actions: {
    restart: () => world.reset(),
    board: () => world.snapshot().humanoid?.mountedInstanceId
      ? world.execute({ type: "vehicle.exit", actorId: riderId })
      : boardNearby(),
    camera: () => {
      const ids = camera_default.input.cycleViewIds;
      world.setCameraView(ids[(ids.indexOf(world.snapshot().camera.viewId ?? "") + 1) % ids.length]);
    },
    hide: () => {
      hudVisible = false;
    }
  }
} });
