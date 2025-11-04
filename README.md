# Randomized Logo Generator - Proof of Concept

A pure JavaScript procedural logo generator that creates professional-looking logos using design principles and controlled randomization.

## Features

- **8 Logo Templates**: Multiple design patterns including geometric shapes, letter marks, waves, monograms, and shields
- **Smart Color Palettes**: Generates harmonious color schemes (monochromatic, complementary, analogous, triadic)
- **Design Principles**: Incorporates balance, symmetry, contrast, and hierarchy
- **Pure SVG Output**: Scalable vector graphics that work at any size
- **No Dependencies**: Vanilla JavaScript only
- **Interactive Demo**: Beautiful web interface to generate and download logos

## Quick Start

1. Open `index.html` in any modern web browser
2. Click "Generate 6 Random Logos" to see examples
3. Click "Regenerate" on any logo to create a new variation
4. Click "Download SVG" to save any logo

## Logo Types

The generator creates 8 different logo styles:

1. **Geometric Circle** - Concentric circles and rings
2. **Geometric Square** - Rotated squares with depth
3. **Letter Mark** - Bold typography on geometric backgrounds
4. **Abstract Waves** - Flowing wave patterns
5. **Symmetric Shape** - Polygons with mirrored elements
6. **Layered Shapes** - Overlapping geometric forms
7. **Monogram** - Overlapping letterforms
8. **Shield** - Badge-style logos

## Usage in Code

```javascript
// Create a new generator instance
const generator = new LogoGenerator();

// Generate a random logo (returns SVG string)
const logo = generator.generate(400, 400);

// Generate with a seed for reproducibility
const logo2 = generator.generate(400, 400, 'my-seed-string');

// Insert into DOM
document.getElementById('container').innerHTML = logo;
```

## Color Schemes

The generator uses four color harmony types:

- **Monochromatic**: Variations of a single hue
- **Complementary**: Opposite colors on the color wheel
- **Analogous**: Adjacent colors on the color wheel
- **Triadic**: Three evenly spaced colors

## Design Philosophy

This generator follows these principles to ensure logos "make sense":

1. **Constrained Randomness** - Random choices within predefined design templates
2. **Color Harmony** - Scientifically-based color combinations
3. **Visual Balance** - Centered designs with symmetry where appropriate
4. **Hierarchy** - Clear focal points and layering
5. **Scalability** - SVG ensures crisp rendering at any size

## Files

- `logo-generator.js` - Core logo generation engine
- `index.html` - Interactive demo and documentation
- `README.md` - This file

## Browser Support

Works in all modern browsers that support:
- SVG
- ES6 JavaScript
- CSS Grid

## Future Enhancements

Potential additions for a production version:

- More logo templates (wordmarks, emblems, combination marks)
- Custom color palette input
- Font variations for text-based logos
- Export to PNG/JPG
- Animation options
- Template preview/selection
- Parameter controls (complexity, style preferences)

## License

This is a proof of concept. Feel free to use and modify as needed.
