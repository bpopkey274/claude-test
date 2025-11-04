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
   * Generate a logo with optional configuration
   * @param {number} width - SVG width
   * @param {number} height - SVG height
   * @param {object} config - Configuration object
   * @returns {string} SVG string
   */
  generate(width = 400, height = 400, config = {}) {
    // Default configuration
    const defaultConfig = {
      template: 'random',
      colorScheme: {
        type: 'random',
        primaryColor: null,
        customColors: null
      },
      text: {
        content: null, // null means random letters
        font: 'Arial',
        weight: 'bold'
      },
      style: {
        complexity: 5,
        strokeWidth: 2,
        opacity: 0.8
      },
      seed: null
    };

    // Merge config with defaults
    config = { ...defaultConfig, ...config };
    config.colorScheme = { ...defaultConfig.colorScheme, ...config.colorScheme };
    config.text = { ...defaultConfig.text, ...config.text };
    config.style = { ...defaultConfig.style, ...config.style };

    // Use seed for reproducible randomness if provided
    const random = config.seed ? this.seededRandom(config.seed) : Math.random;

    // Generate or use specified color palette
    const colorPalette = this.generateColorPalette(random, config.colorScheme);

    // Select template
    let template;
    if (config.template === 'random' || !this.templates.includes(config.template)) {
      template = this.templates[Math.floor(random() * this.templates.length)];
    } else {
      template = config.template;
    }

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
        svg += this.generateGeometricCircle(width, height, colorPalette, random, config);
        break;
      case 'geometric_square':
        svg += this.generateGeometricSquare(width, height, colorPalette, random, config);
        break;
      case 'letter_mark':
        svg += this.generateLetterMark(width, height, colorPalette, random, config);
        break;
      case 'abstract_waves':
        svg += this.generateAbstractWaves(width, height, colorPalette, random, config);
        break;
      case 'symmetric_shape':
        svg += this.generateSymmetricShape(width, height, colorPalette, random, config);
        break;
      case 'layered_shapes':
        svg += this.generateLayeredShapes(width, height, colorPalette, random, config);
        break;
      case 'monogram':
        svg += this.generateMonogram(width, height, colorPalette, random, config);
        break;
      case 'shield':
        svg += this.generateShield(width, height, colorPalette, random, config);
        break;
    }

    svg += '</svg>';
    return svg;
  }

  /**
   * Generate a coherent color palette
   */
  generateColorPalette(random = Math.random, colorConfig = {}) {
    // If custom colors are provided, use them
    if (colorConfig.customColors && Array.isArray(colorConfig.customColors) && colorConfig.customColors.length >= 3) {
      const hue = Math.floor(random() * 360);
      return {
        primary: colorConfig.customColors[0],
        secondary: colorConfig.customColors[1],
        accent: colorConfig.customColors[2],
        background: `hsl(${hue}, 20%, 95%)`
      };
    }

    // Determine hue - either from primaryColor or random
    let hue;
    if (colorConfig.primaryColor) {
      hue = this.hexToHue(colorConfig.primaryColor);
    } else {
      hue = Math.floor(random() * 360);
    }

    // Determine scheme
    const schemes = ['monochromatic', 'complementary', 'analogous', 'triadic'];
    let scheme;
    if (colorConfig.type && colorConfig.type !== 'random' && schemes.includes(colorConfig.type)) {
      scheme = colorConfig.type;
    } else {
      scheme = schemes[Math.floor(random() * schemes.length)];
    }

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
   * Convert hex color to hue
   */
  hexToHue(hex) {
    // Remove # if present
    hex = hex.replace('#', '');

    // Convert to RGB
    const r = parseInt(hex.substring(0, 2), 16) / 255;
    const g = parseInt(hex.substring(2, 4), 16) / 255;
    const b = parseInt(hex.substring(4, 6), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;

    let hue = 0;
    if (delta !== 0) {
      if (max === r) {
        hue = ((g - b) / delta + (g < b ? 6 : 0)) / 6;
      } else if (max === g) {
        hue = ((b - r) / delta + 2) / 6;
      } else {
        hue = ((r - g) / delta + 4) / 6;
      }
    }

    return Math.round(hue * 360);
  }

  /**
   * Geometric circle based logo (concentric circles, segmented circles)
   */
  generateGeometricCircle(width, height, palette, random, config) {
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
  generateGeometricSquare(width, height, palette, random, config) {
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
  generateLetterMark(width, height, palette, random, config) {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let letter;
    if (config && config.text && config.text.content) {
      letter = config.text.content.charAt(0).toUpperCase();
    } else {
      letter = letters[Math.floor(random() * letters.length)];
    }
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
  generateAbstractWaves(width, height, palette, random, config) {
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
  generateSymmetricShape(width, height, palette, random, config) {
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
  generateLayeredShapes(width, height, palette, random, config) {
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
  generateMonogram(width, height, palette, random, config) {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let letter1, letter2;
    if (config && config.text && config.text.content && config.text.content.length >= 2) {
      letter1 = config.text.content.charAt(0).toUpperCase();
      letter2 = config.text.content.charAt(1).toUpperCase();
    } else if (config && config.text && config.text.content && config.text.content.length === 1) {
      letter1 = config.text.content.charAt(0).toUpperCase();
      letter2 = letters[Math.floor(random() * letters.length)];
    } else {
      letter1 = letters[Math.floor(random() * letters.length)];
      letter2 = letters[Math.floor(random() * letters.length)];
    }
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
  generateShield(width, height, palette, random, config) {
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
