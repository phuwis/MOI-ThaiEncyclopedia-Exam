"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Float, Lightformer, PresentationControls, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { BOOK, tex } from "./config";

/** หน่วยในฉาก: 1 = 100 มม. */
const S = 1 / 100;

function useBookTextures() {
  const t = useTexture({
    front: tex("front"),
    back: tex("back"),
    spine: tex("spine"),
    fore: tex("edge-fore"),
    top: tex("edge-top"),
    bottom: tex("edge-bottom"),
    frontMR: tex("front-mr"),
    spineMR: tex("spine-mr"),
    frontGlow: tex("front-glow"),
    spineGlow: tex("spine-glow"),
  });
  const maxAniso = useThree((s) => s.gl.capabilities.getMaxAnisotropy());
  useMemo(() => {
    for (const [k, v] of Object.entries(t)) {
      v.colorSpace = k.endsWith("MR") ? THREE.NoColorSpace : THREE.SRGBColorSpace;
      // anisotropy สูงสุดที่การ์ดจอรองรับ: ตัวอักษรเล็กยังคมเมื่อเล่มเอียง
      v.anisotropy = Math.min(16, maxAniso);
      v.needsUpdate = true;
    }
  }, [t, maxAniso]);
  return t;
}

function Book({ onReady, spin, initialRotation }: { onReady: () => void; spin: boolean; initialRotation: [number, number, number] }) {
  const t = useBookTextures();
  const group = useRef<THREE.Group>(null);
  useEffect(onReady, [onReady]);

  // หมุนช้าๆ เอง (หยุดเมื่อผู้ใช้ตั้งค่าลดการเคลื่อนไหว)
  useFrame((_, dt) => {
    if (spin && group.current) group.current.rotation.y += dt * 0.25;
  });

  const { width: W, height: H, thickness: T } = BOOK.size;
  const B = BOOK.board;
  const spineT = 1.4;
  const pageW = W - spineT - BOOK.overhang.foreEdge;
  const pageH = H - BOOK.overhang.topBottom * 2;
  const pageT = T - B * 2;

  const m = useMemo(() => {
    // ปกเคลือบเงา (ลามิเนต) ตามรูปถ่ายปกจริง
    const gloss = { clearcoat: 0.6, clearcoatRoughness: 0.25 };
    const cloth = new THREE.MeshPhysicalMaterial({ color: BOOK.clothColor, roughness: 0.4, ...gloss });
    const paper = new THREE.MeshStandardMaterial({ color: "#f3ecdc", roughness: 0.95 });
    // ตัวอักษร/ตราปั๊มทอง: metalness/roughness มาจากแผนที่ (G = roughness, B = metalness)
    // + emissive จากภาพทองล้วน ให้ทองสว่างอ่านออกทุกมุม แม้มุมที่ไม่มีแสงสะท้อนเข้าตา
    const foil = (map: THREE.Texture, mr: THREE.Texture, glow: THREE.Texture) =>
      new THREE.MeshPhysicalMaterial(
        BOOK.foil
          ? {
              map,
              roughnessMap: mr,
              metalnessMap: mr,
              roughness: 1,
              metalness: 0.6,
              emissiveMap: glow,
              emissive: "#ffffff",
              emissiveIntensity: BOOK.foilGlow,
              ...gloss,
            }
          : { map, roughness: 0.4, ...gloss },
      );
    const cover = (map: THREE.Texture) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.4, ...gloss });
    const plain = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
    // ลำดับด้านของ BoxGeometry: +x, -x, +y, -y, +z, -z
    return {
      front: [cloth, cloth, cloth, cloth, foil(t.front, t.frontMR, t.frontGlow), cloth],
      back: [cloth, cloth, cloth, cloth, cloth, cover(t.back)],
      spine: [cloth, foil(t.spine, t.spineMR, t.spineGlow), cloth, cloth, cloth, cloth],
      pages: [plain(t.fore), paper, plain(t.top), plain(t.bottom), paper, paper],
    };
  }, [t]);

  return (
    <group ref={group} rotation={initialRotation}>
      {/* ปกหน้า / ปกหลัง (ปกแข็ง) */}
      <mesh position={[0, 0, (T / 2 - B / 2) * S]} material={m.front} castShadow>
        <boxGeometry args={[W * S, H * S, B * S]} />
      </mesh>
      <mesh position={[0, 0, -(T / 2 - B / 2) * S]} material={m.back} castShadow>
        <boxGeometry args={[W * S, H * S, B * S]} />
      </mesh>
      {/* สันหนังสือ */}
      <mesh position={[(-W / 2 + spineT / 2) * S, 0, 0]} material={m.spine}>
        <boxGeometry args={[spineT * S, H * S, T * S]} />
      </mesh>
      {/* เนื้อกระดาษ */}
      <mesh position={[(-W / 2 + spineT + pageW / 2) * S, 0, 0]} material={m.pages}>
        <boxGeometry args={[pageW * S, pageH * S, pageT * S]} />
      </mesh>
    </group>
  );
}

export default function Book3DScene({
  onReady,
  reducedMotion,
  initialRotation = [0.08, -0.55, 0.04],
}: {
  onReady: () => void;
  reducedMotion: boolean;
  /** มุมเริ่มต้นของเล่ม (เรเดียน) */
  initialRotation?: [number, number, number];
}) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.3, 7.2], fov: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      aria-label={`โมเดล 3 มิติของหนังสือ${BOOK.title} ลากเพื่อหมุน`}
    >
      <ambientLight intensity={0.45} />
      <directionalLight position={[3, 5, 6]} intensity={1.5} />
      <directionalLight position={[-4, 2, 4]} intensity={0.45} color="#d9ccff" />
      {/* แสงสะท้อนสำหรับตัวอักษรทอง — สร้างในเครื่อง ไม่ต้องโหลดไฟล์ HDR */}
      <Environment resolution={256}>
        <Lightformer intensity={2} position={[0, 2, 6]} scale={[8, 5, 1]} />
        <Lightformer intensity={1.4} position={[-5, 3, 3]} rotation-y={Math.PI / 4} scale={[5, 5, 1]} color="#ffe2a0" />
        <Lightformer intensity={0.8} position={[5, -1, 3]} rotation-y={-Math.PI / 4} scale={[5, 5, 1]} color="#d9ccff" />
      </Environment>

      {/* ลากเพื่อหมุนตัวเล่ม (กล้องและแสงอยู่กับที่ ทุกด้านจึงสว่างเท่ากันเมื่อหันมาหน้ากล้อง) */}
      <PresentationControls global={false} cursor polar={[-0.35, 0.35]} azimuth={[-Infinity, Infinity]} speed={1.4}>
        <Float enabled={!reducedMotion} speed={1.4} rotationIntensity={0.12} floatIntensity={0.3}>
          <Book onReady={onReady} spin={!reducedMotion} initialRotation={initialRotation} />
        </Float>
      </PresentationControls>
      <ContactShadows position={[0, -1.75, 0]} opacity={0.35} scale={6} blur={2.6} far={3} />
    </Canvas>
  );
}
