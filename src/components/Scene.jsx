import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const MOVE_SPEED = 0.5   // feet per frame
const ROT_SPEED  = 0.02  // radians per frame
const ZOOM_SCALE = 0.1   // feet per deltaY unit
const MIN_RADIUS = 10
const MAX_RADIUS = 500

export default function Scene() {
  const mountRef = useRef(null)

  useEffect(() => {
    const mount = mountRef.current
    const width  = mount.clientWidth
    const height = mount.clientHeight

    // --- Scene ---
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x87ceeb)

    // --- Camera orbit state ---
    const cam = {
      target: new THREE.Vector3(0, 0, 0),
      theta:  0,              // azimuth: 0 = camera at +Z looking toward origin
      phi:    Math.PI / 6,    // elevation: 30°
      radius: 180,
    }

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 2000)

    const syncCamera = () => {
      const { target, theta, phi, radius } = cam
      camera.position.set(
        target.x + radius * Math.sin(theta) * Math.cos(phi),
        target.y + radius * Math.sin(phi),
        target.z + radius * Math.cos(theta) * Math.cos(phi)
      )
      camera.lookAt(target)
    }
    syncCamera()

    // --- Lot ---
    const lot = new THREE.Mesh(
      new THREE.PlaneGeometry(50, 200),
      new THREE.MeshBasicMaterial({ color: 0x5a8a5a })
    )
    lot.rotation.x = -Math.PI / 2
    scene.add(lot)

    // --- Cube: 30'x30'x30', front face flush with front edge of lot (Z=100) ---
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(30, 30, 30),
      new THREE.MeshBasicMaterial({ color: 0xc8b89a })
    )
    cube.position.set(0, 15, 85)
    scene.add(cube)

    // --- Renderer ---
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(window.devicePixelRatio)
    mount.appendChild(renderer.domElement)

    // --- Input ---
    const keys = {}
    const onKeyDown = (e) => { keys[e.key.toLowerCase()] = true }
    const onKeyUp   = (e) => { keys[e.key.toLowerCase()] = false }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup',   onKeyUp)

    const onWheel = (e) => {
      e.preventDefault()
      cam.radius = Math.min(MAX_RADIUS, Math.max(MIN_RADIUS, cam.radius + e.deltaY * ZOOM_SCALE))
    }
    mount.addEventListener('wheel', onWheel, { passive: false })

    // --- Animation loop ---
    let frameId
    const animate = () => {
      frameId = requestAnimationFrame(animate)

      // Horizontal axes relative to current azimuth
      const forward = new THREE.Vector3(-Math.sin(cam.theta), 0, -Math.cos(cam.theta))
      const right   = new THREE.Vector3( Math.cos(cam.theta), 0, -Math.sin(cam.theta))

      if (keys['w']) cam.target.addScaledVector(forward,  MOVE_SPEED)
      if (keys['s']) cam.target.addScaledVector(forward, -MOVE_SPEED)
      if (keys['a']) cam.target.addScaledVector(right,   -MOVE_SPEED)
      if (keys['d']) cam.target.addScaledVector(right,    MOVE_SPEED)
      if (keys['q']) cam.theta += ROT_SPEED  // clockwise from above
      if (keys['e']) cam.theta -= ROT_SPEED  // counter-clockwise from above

      syncCamera()
      renderer.render(scene, camera)
    }
    animate()

    // --- Resize ---
    const onResize = () => {
      const w = mount.clientWidth
      const h = mount.clientHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup',   onKeyUp)
      window.removeEventListener('resize',  onResize)
      mount.removeEventListener('wheel',    onWheel)
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement)
      renderer.dispose()
    }
  }, [])

  return <div ref={mountRef} style={{ width: '100vw', height: '100vh' }} tabIndex={0} />
}
