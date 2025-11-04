/**
 * Randomized Logo Generator - Pure JavaScript
 * Procedurally generates logos that follow design principles
 */

class LogoGenerator {
  constructor() {
    this.templates = [
      'geometric_circle',
      'geometric_square',
      'letter_mark',
      'abstract_waves',
      'symmetric_shape',
      'layered_shapes',
      'monogram',
      'shield'
    ];
  }

  /**
   * Generate a random logo
   * @param {number} width - SVG width
   * @param {number} height - SVG height
   * @param {string} seed - Optional seed for reproducibility
   * @returns {string} SVG string
   */
  generate(width = 400, height = 400, seed = null) {
    // Use seed for reproducible randomness if provided
    const random = seed ? this.seededRandom(seed) : Math.random;

    const colorPalette = this.generateColorPalette(random);
    const template = this.templates[Math.floor(random() * this.templates.length)];

    let svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">`;

    // Background (optional)
    if (random() > 0.5) {
      svg += `<rect width="${width}" height="${height}" fill="${colorPalette.background}"/>`;
    } else {
      svg += `<rect width="${width}" height="${height}" fill="white"/>`;
    }

    // Generate based on template
    switch (template) {
      case 'geometric_circle':
        svg += this.generateGeometricCircle(width, height, colorPalette, random);
        break;
      case 'geometric_square':
        svg += this.generateGeometricSquare(width, height, colorPalette, random);
        break;
      case 'letter_mark':
        svg += this.generateLetterMark(width, height, colorPalette, random);
        break;
      case 'abstract_waves':
        svg += this.generateAbstractWaves(width, height, colorPalette, random);
        break;
      case 'symmetric_shape':
        svg += this.generateSymmetricShape(width, height, colorPalette, random);
        break;
      case 'layered_shapes':
        svg += this.generateLayeredShapes(width, height, colorPalette, random);
        break;
      case 'monogram':
        svg += this.generateMonogram(width, height, colorPalette, random);
        break;
      case 'shield':
        svg += this.generateShield(width, height, colorPalette, random);
        break;
    }

    svg += '</svg>';
    return svg;
  }

  /**
   * Generate a coherent color palette
   */
  generateColorPalette(random = Math.random) {
    const hue = Math.floor(random() * 360);
    const schemes = ['monochromatic', 'complementary', 'analogous', 'triadic'];
    const scheme = schemes[Math.floor(random() * schemes.length)];

    let colors = [];

    switch (scheme) {
      case 'monochromatic':
        colors = [
          `hsl(${hue}, 70%, 50%)`,
          `hsl(${hue}, 70%, 35%)`,
          `hsl(${hue}, 70%, 65%)`,
        ];
        break;
      case 'complementary':
        colors = [
          `hsl(${hue}, 70%, 50%)`,
          `hsl(${(hue + 180) % 360}, 70%, 50%)`,
          `hsl(${hue}, 70%, 35%)`,
        ];
        break;
      case 'analogous':
        colors = [
          `hsl(${hue}, 70%, 50%)`,
          `hsl(${(hue + 30) % 360}, 70%, 50%)`,
          `hsl(${(hue - 30 + 360) % 360}, 70%, 50%)`,
        ];
        break;
      case 'triadic':
        colors = [
          `hsl(${hue}, 70%, 50%)`,
          `hsl(${(hue + 120) % 360}, 70%, 50%)`,
          `hsl(${(hue + 240) % 360}, 70%, 50%)`,
        ];
        break;
    }

    return {
      primary: colors[0],
      secondary: colors[1],
      accent: colors[2],
      background: `hsl(${hue}, 20%, 95%)`
    };
  }

  /**
   * Geometric circle based logo (concentric circles, segmented circles)
   */
  generateGeometricCircle(width, height, palette, random) {
    const cx = width / 2;
    const cy = height / 2;
    const maxRadius = Math.min(width, height) * 0.4;

    let svg = '';
    const numCircles = 2 + Math.floor(random() * 3);

    for (let i = 0; i < numCircles; i++) {
      const radius = maxRadius * (1 - i * 0.25);
      const color = [palette.primary, palette.secondary, palette.accent][i % 3];

      if (random() > 0.5) {
        // Full circle
        svg += `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${color}" opacity="${0.8 - i * 0.2}"/>`;
      } else {
        // Ring
        svg += `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${color}" stroke-width="${20 + i * 10}"/>`;
      }
    }

    // Add center element
    if (random() > 0.5) {
      svg += `<circle cx="${cx}" cy="${cy}" r="${maxRadius * 0.2}" fill="${palette.accent}"/>`;
    }

    return svg;
  }

  /**
   * Geometric square based logo
   */
  generateGeometricSquare(width, height, palette, random) {
    const cx = width / 2;
    const cy = height / 2;
    const size = Math.min(width, height) * 0.6;

    let svg = '';
    const rotation = random() * 45;
    const numSquares = 2 + Math.floor(random() * 3);

    for (let i = 0; i < numSquares; i++) {
      const currentSize = size * (1 - i * 0.25);
      const x = cx - currentSize / 2;
      const y = cy - currentSize / 2;
      const color = [palette.primary, palette.secondary, palette.accent][i % 3];
      const rot = rotation + i * 15;

      svg += `<rect x="${x}" y="${y}" width="${currentSize}" height="${currentSize}"
              fill="${color}" opacity="${0.8 - i * 0.15}"
              transform="rotate(${rot}, ${cx}, ${cy})"/>`;
    }

    return svg;
  }

  /**
   * Letter mark logo (stylized initials)
   */
  generateLetterMark(width, height, palette, random) {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const letter = letters[Math.floor(random() * letters.length)];
    const cx = width / 2;
    const cy = height / 2;

    let svg = '';

    // Background shape
    const shapeType = Math.floor(random() * 3);
    if (shapeType === 0) {
      // Circle
      svg += `<circle cx="${cx}" cy="${cy}" r="${Math.min(width, height) * 0.4}" fill="${palette.primary}"/>`;
    } else if (shapeType === 1) {
      // Square
      const size = Math.min(width, height) * 0.7;
      svg += `<rect x="${cx - size/2}" y="${cy - size/2}" width="${size}" height="${size}"
              fill="${palette.primary}" rx="20"/>`;
    } else {
      // Hexagon
      svg += this.createPolygon(cx, cy, Math.min(width, height) * 0.4, 6, palette.primary);
    }

    // Letter
    svg += `<text x="${cx}" y="${cy}"
            font-family="Arial, sans-serif" font-size="${Math.min(width, height) * 0.5}"
            font-weight="bold" fill="white"
            text-anchor="middle" dominant-baseline="central">${letter}</text>`;

    return svg;
  }

  /**
   * Abstract waves pattern
   */
  generateAbstractWaves(width, height, palette, random) {
    let svg = '';
    const numWaves = 2 + Math.floor(random() * 3);

    for (let i = 0; i < numWaves; i++) {
      const amplitude = 50 + random() * 50;
      const frequency = 1 + random() * 2;
      const yOffset = height * (0.3 + i * 0.2);
      const color = [palette.primary, palette.secondary, palette.accent][i % 3];

      let path = `M 0 ${yOffset}`;
      for (let x = 0; x <= width; x += 10) {
        const y = yOffset + Math.sin(x * frequency * 0.01) * amplitude;
        path += ` L ${x} ${y}`;
      }
      path += ` L ${width} ${height} L 0 ${height} Z`;

      svg += `<path d="${path}" fill="${color}" opacity="0.7"/>`;
    }

    return svg;
  }

  /**
   * Symmetric shape (mirrored design)
   */
  generateSymmetricShape(width, height, palette, random) {
    const cx = width / 2;
    const cy = height / 2;
    const numSides = 3 + Math.floor(random() * 6); // 3-8 sides
    const radius = Math.min(width, height) * 0.35;

    let svg = '';

    // Outer polygon
    svg += this.createPolygon(cx, cy, radius, numSides, palette.primary);

    // Inner polygon
    svg += this.createPolygon(cx, cy, radius * 0.6, numSides, palette.secondary, 360 / numSides / 2);

    // Center element
    if (random() > 0.5) {
      svg += `<circle cx="${cx}" cy="${cy}" r="${radius * 0.2}" fill="${palette.accent}"/>`;
    } else {
      svg += this.createPolygon(cx, cy, radius * 0.2, numSides, palette.accent);
    }

    return svg;
  }

  /**
   * Layered shapes
   */
  generateLayeredShapes(width, height, palette, random) {
    const cx = width / 2;
    const cy = height / 2;
    let svg = '';

    const shapes = ['circle', 'square', 'triangle'];
    const numLayers = 3 + Math.floor(random() * 2);

    for (let i = numLayers - 1; i >= 0; i--) {
      const size = Math.min(width, height) * 0.5 * (1 - i * 0.15);
      const shape = shapes[Math.floor(random() * shapes.length)];
      const color = [palette.primary, palette.secondary, palette.accent][i % 3];
      const offset = i * 20;

      switch (shape) {
        case 'circle':
          svg += `<circle cx="${cx + offset}" cy="${cy - offset}" r="${size}" fill="${color}" opacity="0.8"/>`;
          break;
        case 'square':
          svg += `<rect x="${cx - size + offset}" y="${cy - size - offset}" width="${size * 2}" height="${size * 2}"
                  fill="${color}" opacity="0.8" rx="10"/>`;
          break;
        case 'triangle':
          svg += this.createPolygon(cx + offset, cy - offset, size, 3, color, 0, 0.8);
          break;
      }
    }

    return svg;
  }

  /**
   * Monogram style (overlapping letters)
   */
  generateMonogram(width, height, palette, random) {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const letter1 = letters[Math.floor(random() * letters.length)];
    const letter2 = letters[Math.floor(random() * letters.length)];
    const cx = width / 2;
    const cy = height / 2;
    const fontSize = Math.min(width, height) * 0.6;

    let svg = '';

    // Optional background circle
    if (random() > 0.3) {
      svg += `<circle cx="${cx}" cy="${cy}" r="${Math.min(width, height) * 0.45}"
              fill="${palette.primary}" opacity="0.2"/>`;
    }

    // First letter
    svg += `<text x="${cx - fontSize * 0.15}" y="${cy}"
            font-family="Georgia, serif" font-size="${fontSize}"
            font-weight="bold" fill="${palette.primary}"
            text-anchor="middle" dominant-baseline="central">${letter1}</text>`;

    // Second letter
    svg += `<text x="${cx + fontSize * 0.15}" y="${cy}"
            font-family="Georgia, serif" font-size="${fontSize}"
            font-weight="bold" fill="${palette.secondary}"
            text-anchor="middle" dominant-baseline="central" opacity="0.8">${letter2}</text>`;

    return svg;
  }

  /**
   * Shield/badge style logo
   */
  generateShield(width, height, palette, random) {
    const cx = width / 2;
    const cy = height / 2;
    const w = width * 0.6;
    const h = height * 0.7;

    // Shield path
    const shieldPath = `
      M ${cx} ${cy - h/2}
      L ${cx + w/2} ${cy - h/3}
      L ${cx + w/2} ${cy + h/4}
      Q ${cx + w/2} ${cy + h/2} ${cx} ${cy + h/2}
      Q ${cx - w/2} ${cy + h/2} ${cx - w/2} ${cy + h/4}
      L ${cx - w/2} ${cy - h/3}
      Z
    `;

    let svg = `<path d="${shieldPath}" fill="${palette.primary}"/>`;

    // Inner decoration
    const innerPath = `
      M ${cx} ${cy - h/2 + 30}
      L ${cx + w/2 - 30} ${cy - h/3 + 20}
      L ${cx + w/2 - 30} ${cy + h/4 - 20}
      Q ${cx + w/2 - 30} ${cy + h/2 - 40} ${cx} ${cy + h/2 - 40}
      Q ${cx - w/2 + 30} ${cy + h/2 - 40} ${cx - w/2 + 30} ${cy + h/4 - 20}
      L ${cx - w/2 + 30} ${cy - h/3 + 20}
      Z
    `;

    svg += `<path d="${innerPath}" fill="${palette.secondary}"/>`;

    // Center element
    if (random() > 0.5) {
      svg += `<circle cx="${cx}" cy="${cy}" r="${w * 0.15}" fill="${palette.accent}"/>`;
    } else {
      svg += `<polygon points="${cx},${cy - w * 0.15} ${cx + w * 0.13},${cy + w * 0.1} ${cx - w * 0.13},${cy + w * 0.1}"
              fill="${palette.accent}"/>`;
    }

    return svg;
  }

  /**
   * Helper: Create a polygon
   */
  createPolygon(cx, cy, radius, sides, fill, rotation = 0, opacity = 1) {
    let points = [];
    for (let i = 0; i < sides; i++) {
      const angle = (2 * Math.PI * i) / sides - Math.PI / 2 + (rotation * Math.PI / 180);
      const x = cx + radius * Math.cos(angle);
      const y = cy + radius * Math.sin(angle);
      points.push(`${x},${y}`);
    }
    return `<polygon points="${points.join(' ')}" fill="${fill}" opacity="${opacity}"/>`;
  }

  /**
   * Simple seeded random number generator
   */
  seededRandom(seed) {
    let value = this.hashCode(seed);
    return function() {
      value = (value * 9301 + 49297) % 233280;
      return value / 233280;
    };
  }

  hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }
}

// Export for use in browser or Node.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = LogoGenerator;
}
