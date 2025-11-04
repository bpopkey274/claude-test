const LogoGenerator = require('./logo-generator.js');

const generator = new LogoGenerator();

console.log('Testing LogoGenerator with new configuration system...\n');

// Test 1: Default random generation (backward compatibility)
console.log('Test 1: Default random generation');
const svg1 = generator.generate(400, 400);
console.log(svg1.includes('<svg') ? '✓ Generated SVG successfully' : '✗ Failed to generate SVG');

// Test 2: Specific template
console.log('\nTest 2: Specific template (geometric_circle)');
const svg2 = generator.generate(400, 400, {
  template: 'geometric_circle'
});
console.log(svg2.includes('<svg') ? '✓ Generated SVG successfully' : '✗ Failed to generate SVG');

// Test 3: Custom color
console.log('\nTest 3: Custom primary color');
const svg3 = generator.generate(400, 400, {
  template: 'letter_mark',
  colorScheme: {
    type: 'monochromatic',
    primaryColor: '#ff5733'
  }
});
console.log(svg3.includes('<svg') ? '✓ Generated SVG successfully' : '✗ Failed to generate SVG');

// Test 4: Custom text
console.log('\nTest 4: Custom text (monogram)');
const svg4 = generator.generate(400, 400, {
  template: 'monogram',
  text: {
    content: 'AB'
  }
});
console.log(svg4.includes('<svg') ? '✓ Generated SVG successfully' : '✗ Failed to generate SVG');

// Test 5: All templates
console.log('\nTest 5: All templates generation');
const templates = [
  'geometric_circle',
  'geometric_square',
  'letter_mark',
  'abstract_waves',
  'symmetric_shape',
  'layered_shapes',
  'monogram',
  'shield'
];

let allSuccess = true;
templates.forEach(template => {
  const svg = generator.generate(400, 400, { template });
  const success = svg.includes('<svg');
  console.log(`  ${template}: ${success ? '✓' : '✗'}`);
  if (!success) allSuccess = false;
});

console.log(allSuccess ? '\n✓ All tests passed!' : '\n✗ Some tests failed');
