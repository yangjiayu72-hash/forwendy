import * as THREE from 'three';

// Custom particle shader for soft glow effect
const particleVertexShader = `
    attribute float size;
    attribute vec3 customColor;
    attribute float alpha;

    varying vec3 vColor;
    varying float vAlpha;

    void main() {
        vColor = customColor;
        vAlpha = alpha;

        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * (300.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
    }
`;

const particleFragmentShader = `
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
        // Create soft circular gradient
        vec2 center = gl_PointCoord - vec2(0.5);
        float dist = length(center);

        // Soft falloff from center to edge
        float alpha = smoothstep(0.5, 0.0, dist) * vAlpha;

        if (alpha < 0.01) discard;

        gl_FragColor = vec4(vColor, alpha);
    }
`;

class ParticleChristmasTree {
    constructor() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });

        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        document.body.appendChild(this.renderer.domElement);

        // Camera position
        this.camera.position.set(0, 5, 20);
        this.camera.lookAt(0, 5, 0);

        // Interaction variables
        this.isDragging = false;
        this.previousMousePosition = { x: 0, y: 0 };
        this.rotationVelocity = 0;
        this.targetRotation = 0;
        this.currentRotation = 0;

        // Container for the main tree
        this.treeGroup = new THREE.Group();
        this.scene.add(this.treeGroup);

        // Time for animations
        this.time = 0;

        this.init();
    }

    init() {
        // Create particle systems
        this.createMainTree();
        this.createStar();
        this.createBackgroundTrees();
        this.createSnow();

        // Setup interaction
        this.setupInteraction();

        // Handle window resize
        window.addEventListener('resize', () => this.onWindowResize());

        // Start animation loop
        this.animate();
    }

    createMainTree() {
        const particleCount = 8000;
        const geometry = new THREE.BufferGeometry();

        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const sizes = new Float32Array(particleCount);
        const alphas = new Float32Array(particleCount);
        const flowOffsets = new Float32Array(particleCount); // For downward flow effect

        // Create spiral ribbon
        const turns = 15; // Number of spiral turns
        const heightRange = 10; // Tree height
        const baseRadius = 4; // Bottom radius

        for (let i = 0; i < particleCount; i++) {
            const t = i / particleCount;

            // Spiral parameters
            const height = t * heightRange;
            const angle = t * Math.PI * 2 * turns;

            // Radius decreases as we go up (cone shape)
            const radius = baseRadius * (1 - t * 0.85);

            // Add some randomness to create a ribbon effect
            const ribbonWidth = 0.3;
            const randomOffset = (Math.random() - 0.5) * ribbonWidth;
            const angleOffset = (Math.random() - 0.5) * 0.3;

            // Calculate position
            const x = (radius + randomOffset) * Math.cos(angle + angleOffset);
            const y = height;
            const z = (radius + randomOffset) * Math.sin(angle + angleOffset);

            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;

            // Soft pink-white color
            const colorVariation = Math.random() * 0.2;
            colors[i * 3] = 1.0; // R
            colors[i * 3 + 1] = 0.8 + colorVariation; // G (pink-white)
            colors[i * 3 + 2] = 0.9 + colorVariation; // B

            // Varying sizes for depth
            sizes[i] = Math.random() * 15 + 8;

            // Varying alpha for softer look
            alphas[i] = 0.6 + Math.random() * 0.4;

            // Flow offset for downward motion
            flowOffsets[i] = Math.random() * Math.PI * 2;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('customColor', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        geometry.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));
        geometry.setAttribute('flowOffset', new THREE.BufferAttribute(flowOffsets, 1));

        const material = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 }
            },
            vertexShader: particleVertexShader,
            fragmentShader: particleFragmentShader,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        this.mainTreeParticles = new THREE.Points(geometry, material);
        this.treeGroup.add(this.mainTreeParticles);

        // Store for animation
        this.mainTreeGeometry = geometry;
        this.originalPositions = positions.slice();
        this.flowOffsets = flowOffsets;
    }

    createStar() {
        const starParticleCount = 500;
        const geometry = new THREE.BufferGeometry();

        const positions = new Float32Array(starParticleCount * 3);
        const colors = new Float32Array(starParticleCount * 3);
        const sizes = new Float32Array(starParticleCount);
        const alphas = new Float32Array(starParticleCount);

        // Create 5-point star shape
        const starPoints = [];
        const outerRadius = 0.6;
        const innerRadius = 0.25;

        for (let i = 0; i < 5; i++) {
            // Outer point
            const outerAngle = (i * Math.PI * 2 / 5) - Math.PI / 2;
            starPoints.push({
                x: Math.cos(outerAngle) * outerRadius,
                z: Math.sin(outerAngle) * outerRadius
            });

            // Inner point
            const innerAngle = ((i + 0.5) * Math.PI * 2 / 5) - Math.PI / 2;
            starPoints.push({
                x: Math.cos(innerAngle) * innerRadius,
                z: Math.sin(innerAngle) * innerRadius
            });
        }

        // Distribute particles across star shape
        for (let i = 0; i < starParticleCount; i++) {
            const pointIndex = Math.floor(Math.random() * starPoints.length);
            const nextPointIndex = (pointIndex + 1) % starPoints.length;

            const t = Math.random();
            const point = starPoints[pointIndex];
            const nextPoint = starPoints[nextPointIndex];

            // Interpolate between points with some randomness
            const x = point.x + (nextPoint.x - point.x) * t + (Math.random() - 0.5) * 0.1;
            const z = point.z + (nextPoint.z - point.z) * t + (Math.random() - 0.5) * 0.1;
            const y = 10.5 + (Math.random() - 0.5) * 0.2; // Top of tree

            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;

            // Bright yellow-white color
            colors[i * 3] = 1.0;
            colors[i * 3 + 1] = 1.0;
            colors[i * 3 + 2] = 0.7 + Math.random() * 0.3;

            sizes[i] = Math.random() * 20 + 15; // Larger, brighter particles
            alphas[i] = 0.8 + Math.random() * 0.2;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('customColor', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        geometry.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));

        const material = new THREE.ShaderMaterial({
            vertexShader: particleVertexShader,
            fragmentShader: particleFragmentShader,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        this.starParticles = new THREE.Points(geometry, material);
        this.treeGroup.add(this.starParticles);
    }

    createBackgroundTrees() {
        this.backgroundTrees = [];

        // Create two smaller trees in the background
        const treeConfigs = [
            { x: -8, z: -5, scale: 0.5, rotation: 0.3 },
            { x: 7, z: -6, scale: 0.4, rotation: -0.5 }
        ];

        treeConfigs.forEach(config => {
            const tree = this.createSmallTree();
            tree.position.set(config.x, 0, config.z);
            tree.scale.set(config.scale, config.scale, config.scale);
            tree.rotation.y = config.rotation;
            this.scene.add(tree);
            this.backgroundTrees.push(tree);
        });
    }

    createSmallTree() {
        const particleCount = 3000;
        const geometry = new THREE.BufferGeometry();

        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const sizes = new Float32Array(particleCount);
        const alphas = new Float32Array(particleCount);

        const turns = 12;
        const heightRange = 10;
        const baseRadius = 4;

        for (let i = 0; i < particleCount; i++) {
            const t = i / particleCount;
            const height = t * heightRange;
            const angle = t * Math.PI * 2 * turns;
            const radius = baseRadius * (1 - t * 0.85);

            const ribbonWidth = 0.25;
            const randomOffset = (Math.random() - 0.5) * ribbonWidth;

            const x = (radius + randomOffset) * Math.cos(angle);
            const y = height;
            const z = (radius + randomOffset) * Math.sin(angle);

            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;

            // Dimmer, bluer color for depth
            colors[i * 3] = 0.7;
            colors[i * 3 + 1] = 0.8;
            colors[i * 3 + 2] = 1.0;

            sizes[i] = Math.random() * 10 + 5;
            alphas[i] = 0.3 + Math.random() * 0.2;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('customColor', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        geometry.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));

        const material = new THREE.ShaderMaterial({
            vertexShader: particleVertexShader,
            fragmentShader: particleFragmentShader,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        return new THREE.Points(geometry, material);
    }

    createSnow() {
        const snowCount = 2000;
        const geometry = new THREE.BufferGeometry();

        const positions = new Float32Array(snowCount * 3);
        const colors = new Float32Array(snowCount * 3);
        const sizes = new Float32Array(snowCount);
        const alphas = new Float32Array(snowCount);
        const velocities = new Float32Array(snowCount);

        const range = 30;

        for (let i = 0; i < snowCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * range;
            positions[i * 3 + 1] = Math.random() * range;
            positions[i * 3 + 2] = (Math.random() - 0.5) * range;

            // White color
            colors[i * 3] = 1.0;
            colors[i * 3 + 1] = 1.0;
            colors[i * 3 + 2] = 1.0;

            sizes[i] = Math.random() * 5 + 2;
            alphas[i] = 0.3 + Math.random() * 0.3;
            velocities[i] = Math.random() * 0.02 + 0.01; // Random fall speed
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('customColor', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        geometry.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));

        const material = new THREE.ShaderMaterial({
            vertexShader: particleVertexShader,
            fragmentShader: particleFragmentShader,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        this.snowParticles = new THREE.Points(geometry, material);
        this.scene.add(this.snowParticles);

        this.snowVelocities = velocities;
    }

    setupInteraction() {
        let mouseDown = false;

        this.renderer.domElement.addEventListener('mousedown', (e) => {
            mouseDown = true;
            this.isDragging = true;
            this.previousMousePosition = { x: e.clientX, y: e.clientY };
        });

        this.renderer.domElement.addEventListener('mousemove', (e) => {
            if (!mouseDown) return;

            const deltaX = e.clientX - this.previousMousePosition.x;

            // Rotation speed proportional to drag distance
            this.rotationVelocity = deltaX * 0.01;
            this.targetRotation += deltaX * 0.005;

            this.previousMousePosition = { x: e.clientX, y: e.clientY };
        });

        this.renderer.domElement.addEventListener('mouseup', () => {
            mouseDown = false;
            this.isDragging = false;
        });

        this.renderer.domElement.addEventListener('mouseleave', () => {
            mouseDown = false;
            this.isDragging = false;
        });

        // Touch support
        this.renderer.domElement.addEventListener('touchstart', (e) => {
            mouseDown = true;
            this.isDragging = true;
            this.previousMousePosition = {
                x: e.touches[0].clientX,
                y: e.touches[0].clientY
            };
        });

        this.renderer.domElement.addEventListener('touchmove', (e) => {
            if (!mouseDown) return;

            const deltaX = e.touches[0].clientX - this.previousMousePosition.x;

            this.rotationVelocity = deltaX * 0.01;
            this.targetRotation += deltaX * 0.005;

            this.previousMousePosition = {
                x: e.touches[0].clientX,
                y: e.touches[0].clientY
            };
        });

        this.renderer.domElement.addEventListener('touchend', () => {
            mouseDown = false;
            this.isDragging = false;
        });
    }

    updateTreeAnimation() {
        // Smooth rotation with inertia
        if (!this.isDragging) {
            this.rotationVelocity *= 0.95; // Damping
        }

        this.currentRotation += (this.targetRotation - this.currentRotation) * 0.1;
        this.treeGroup.rotation.y = this.currentRotation;

        // Downward flowing motion effect
        const positions = this.mainTreeGeometry.attributes.position.array;
        const flowSpeed = 0.05;

        for (let i = 0; i < positions.length / 3; i++) {
            const originalIndex = i * 3;

            // Get original position
            const originalX = this.originalPositions[originalIndex];
            const originalY = this.originalPositions[originalIndex + 1];
            const originalZ = this.originalPositions[originalIndex + 2];

            // Calculate flow effect (downward wave)
            const flowPhase = this.flowOffsets[i] + this.time * flowSpeed;
            const flowIntensity = Math.sin(flowPhase) * 0.1;

            // Apply flow with slight stretch
            positions[originalIndex] = originalX * (1 + flowIntensity * 0.1);
            positions[originalIndex + 1] = originalY + flowIntensity;
            positions[originalIndex + 2] = originalZ * (1 + flowIntensity * 0.1);

            // Add stretch effect during rotation
            const stretchFactor = Math.abs(this.rotationVelocity) * 0.5;
            positions[originalIndex] *= (1 + stretchFactor);
            positions[originalIndex + 2] *= (1 + stretchFactor);
        }

        this.mainTreeGeometry.attributes.position.needsUpdate = true;

        // Pulse effect on star
        if (this.starParticles) {
            const starSizes = this.starParticles.geometry.attributes.size.array;
            for (let i = 0; i < starSizes.length; i++) {
                const pulse = Math.sin(this.time * 0.05 + i * 0.1) * 2;
                starSizes[i] = 15 + pulse + Math.random() * 5;
            }
            this.starParticles.geometry.attributes.size.needsUpdate = true;
        }
    }

    updateSnow() {
        const positions = this.snowParticles.geometry.attributes.position.array;

        for (let i = 0; i < positions.length / 3; i++) {
            const index = i * 3 + 1;

            // Fall down
            positions[index] -= this.snowVelocities[i];

            // Reset to top when reaching bottom
            if (positions[index] < 0) {
                positions[index] = 30;
                positions[i * 3] = (Math.random() - 0.5) * 30;
                positions[i * 3 + 2] = (Math.random() - 0.5) * 30;
            }

            // Add slight horizontal drift
            positions[i * 3] += Math.sin(this.time * 0.01 + i) * 0.005;
        }

        this.snowParticles.geometry.attributes.position.needsUpdate = true;
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        this.time += 1;

        // Update animations
        this.updateTreeAnimation();
        this.updateSnow();

        // Render scene
        this.renderer.render(this.scene, this.camera);
    }
}

// Initialize the scene
new ParticleChristmasTree();
