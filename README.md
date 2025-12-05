# Particle Christmas Tree 🎄✨

An interactive 3D Christmas tree made entirely of glowing particle streams, rendered with Three.js and custom WebGL shaders.

## Features

### Visual Elements
- **Main Christmas Tree**: A spiral ribbon of 8,000+ pink-white glowing particles that form a conical tree shape
- **Five-Point Star**: 500 bright particles forming a star at the tree's peak with pulsing animation
- **Background Trees**: Two smaller particle trees positioned behind the main tree for depth
- **Falling Snow**: 2,000 white particles floating down at varying speeds throughout the scene
- **Full-Black Space**: Pure black background (RGB: 0,0,0) for maximum contrast

### Particle Effects
- **Soft Glow**: Custom fragment shader creates smooth circular gradients with no hard edges
- **Brightness Falloff**: Each particle fades from bright center to transparent edge
- **Additive Blending**: Particles blend together creating brighter overlapping regions
- **Size Variation**: Random particle sizes create natural depth perception
- **Alpha Variation**: Varying transparency adds organic feel

### Dynamic Motion
1. **Interactive Rotation**
   - Drag horizontally to rotate the tree around its vertical axis
   - Rotation speed is proportional to drag distance
   - Smooth inertia effect continues rotation after drag ends
   - Damping gradually slows the rotation

2. **Particle Ribbon Stretch**
   - During rotation, particles slightly stretch in the direction of motion
   - Creates realistic inertia effect following rotation velocity
   - Returns to original shape when rotation slows

3. **Downward Light Flow**
   - Continuous downward flowing wave effect along the particle ribbon
   - Simulates light sliding down the tree surface
   - Seamless looping animation using sine wave function
   - Each particle has unique phase offset for natural variation

4. **Star Pulse**
   - Star particles pulse brighter and dimmer continuously
   - Each particle has slightly different pulse timing
   - Creates twinkling effect

5. **Snow Animation**
   - Each snowflake falls at its own random speed
   - Slight horizontal drift adds natural movement
   - Particles reset to top when reaching bottom for infinite loop
   - Random repositioning prevents pattern repetition

### Technical Implementation

#### Particle System
- Uses Three.js `Points` geometry with custom shaders
- Efficient GPU-based rendering of thousands of particles
- `BufferGeometry` for optimal performance

#### Custom Shaders
```glsl
// Vertex Shader: Handles particle positioning and size
- Custom attributes: size, color, alpha
- Camera-relative point sizing for perspective
- Smooth integration with Three.js transform matrices

// Fragment Shader: Creates soft glow effect
- Circular gradient from center to edge
- Smooth step function for soft falloff
- Alpha discard for performance
```

#### Spiral Generation Algorithm
- Parametric spiral equation: radius decreases with height
- 15 complete turns from bottom to top
- Ribbon width created by random offset perpendicular to spiral
- Base radius: 4 units, top radius: 0.6 units
- Height: 10 units

#### Interaction System
- Mouse and touch event support
- Velocity-based rotation with damping
- Smooth interpolation prevents jittery movement
- Target rotation system allows continuous spinning

## File Structure

```
forwendy/
├── index.html      # Main HTML file with canvas setup
├── main.js         # Complete Three.js implementation
└── README.md       # This file
```

## How to Run

### Option 1: Local Server (Recommended)
```bash
# Using Python 3
python -m http.server 8000

# Or using Python 2
python -m SimpleHTTPServer 8000

# Or using Node.js
npx http-server -p 8000
```

Then open: `http://localhost:8000`

### Option 2: Direct File
Some browsers allow opening `index.html` directly, but this may have CORS restrictions with modules.

## Browser Requirements

- Modern browser with WebGL 2.0 support
- ES6 module support
- Recommended: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+

## Performance

- **Particle Count**: ~13,500 total particles
  - Main tree: 8,000 particles
  - Star: 500 particles
  - Background trees: 3,000 particles each (6,000 total)
  - Snow: 2,000 particles

- **Optimization Techniques**:
  - GPU-based particle rendering
  - Efficient buffer updates
  - Depth write disabled for transparency
  - Additive blending for performance

## Controls

- **Mouse Drag**: Click and drag horizontally to rotate the tree
- **Touch Drag**: Touch and swipe horizontally on mobile devices
- **Inertia**: Release drag to let the tree continue spinning with momentum

## Color Palette

- **Main Tree**: Pink-white glow (RGB: 255, 204-255, 230-255)
- **Star**: Bright yellow-white (RGB: 255, 255, 178-255)
- **Background Trees**: Blue-white (RGB: 179, 204, 255)
- **Snow**: Pure white (RGB: 255, 255, 255)
- **Background**: Pure black (RGB: 0, 0, 0)

## Customization

Edit `main.js` to modify:

- **Particle counts**: Change `particleCount` variables
- **Tree shape**: Adjust `turns`, `heightRange`, `baseRadius` in spiral generation
- **Colors**: Modify RGB values in color assignments
- **Speeds**: Adjust `flowSpeed`, damping factors, animation speeds
- **Sizes**: Change particle size ranges
- **Camera**: Modify camera position and FOV

## Physics & Mathematics

### Spiral Equation
```
x = radius(t) * cos(angle(t))
y = t * heightRange
z = radius(t) * sin(angle(t))

where:
  t ∈ [0, 1] (parametric value)
  radius(t) = baseRadius * (1 - 0.85t)
  angle(t) = t * 2π * turns
```

### Flow Animation
```
flowPhase = offset + time * flowSpeed
flowIntensity = sin(flowPhase) * amplitude
position' = position + flowIntensity
```

### Rotation Interpolation
```
currentRotation += (targetRotation - currentRotation) * smoothing
velocity *= damping (when not dragging)
```

## License

MIT License - Feel free to use and modify for your projects!

## Credits

Built with:
- [Three.js](https://threejs.org/) - 3D graphics library
- WebGL - Hardware-accelerated graphics
- GLSL - Shader programming

---

Merry Christmas! 🎄✨
