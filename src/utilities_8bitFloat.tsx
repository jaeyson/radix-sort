// utilities_8bitFloat.tsx
// ===================================================================
// 8-BIT FLOAT CONSTANTS - ALL VALUES COMPUTED FROM THESE PATTERNS
// ===================================================================

// Primary 8-bit patterns for our examples
export const EXAMPLE_1_BITS = '00100001'; // Must be positive (starts with 0) - gives 0.5078125
export const EXAMPLE_2_BITS = '01001011'; // Must be positive (starts with 0) - changed to positive

// Computed values from the bit patterns
function decode8BitFloat(bits: string) {
  console.assert(bits.length === 8, `Bit string must be 8 bits, got ${bits.length}`);
  console.assert(
    bits[0] === '0',
    `Example must be positive (sign bit = 0), got ${bits[0]}`,
  );

  const sign = parseInt(bits[0]);
  const exponentBits = bits.substring(1, 5);
  const mantissaBits = bits.substring(5, 8);

  const exponentValue = parseInt(exponentBits, 2);
  const mantissaValue = parseInt(mantissaBits, 2);
  const bias = 7;
  const actualExponent = exponentValue - bias;

  // Calculate mantissa in decimal (fractional part after implicit 1)
  const mantissaFraction = mantissaValue / 8.0; // 3 bits = 2^3 = 8
  const mantissaDecimal = 1.0 + mantissaFraction; // Add implicit 1

  // Calculate final float value
  const floatValue = Math.pow(2, actualExponent) * mantissaDecimal;

  return {
    BINARY: bits,
    SIGN: bits[0],
    EXPONENT: exponentBits,
    MANTISSA: mantissaBits,
    EXPONENT_DECIMAL: exponentValue,
    EXPONENT_UNBIASED: actualExponent,
    MANTISSA_DECIMAL: mantissaDecimal,
    MANTISSA_FRACTION: mantissaFraction,
    FLOAT_VALUE: floatValue,
    DISPLAY: floatValue.toString(),
  };
}

// Computed examples
export const FLOAT_8BIT_EXAMPLES = {
  EXAMPLE_1: decode8BitFloat(EXAMPLE_1_BITS),
  EXAMPLE_2: decode8BitFloat(EXAMPLE_2_BITS),
} as const;

// Assertions to ensure examples are positive
console.assert(
  FLOAT_8BIT_EXAMPLES.EXAMPLE_1.SIGN === '0',
  'Example 1 must be positive',
);
console.assert(
  FLOAT_8BIT_EXAMPLES.EXAMPLE_2.SIGN === '0',
  'Example 2 must be positive',
);

// Text content constants
export const TEXT_CONTENT = {
  SIGN_PLUS: '+',
  DECIMAL_POINT: '',
  EXPONENT_BASE: ' × 2',
  SIGN_LABEL: 'sign',
  MANTISSA_LABEL: 'mantissa',
  EXPONENT_LABEL: 'exponent',
  SIGN_BITS_LABEL: '1 bit',
  EXPONENT_BITS_LABEL: '4 bits',
  MANTISSA_BITS_LABEL: '3 bits',
  BIASED_FORMAT: 'biased format',
  BRACE_LEFT: '{',
  BRACE_RIGHT: '}',
  COMPARISON_LESS: '<',
  // Computed values from bit patterns
  FLOAT_EXAMPLE_1: FLOAT_8BIT_EXAMPLES.EXAMPLE_1.DISPLAY,
  FLOAT_EXAMPLE_2: FLOAT_8BIT_EXAMPLES.EXAMPLE_2.DISPLAY,
  INT_EXAMPLE_1: parseInt(EXAMPLE_1_BITS, 2).toString(), // Binary to decimal
  INT_EXAMPLE_2: parseInt(EXAMPLE_2_BITS, 2).toString(), // Binary to decimal
  EXPONENT_1: FLOAT_8BIT_EXAMPLES.EXAMPLE_1.EXPONENT_UNBIASED.toString(),
  EXPONENT_2: FLOAT_8BIT_EXAMPLES.EXAMPLE_2.EXPONENT_UNBIASED.toString(),
  MANTISSA_1: FLOAT_8BIT_EXAMPLES.EXAMPLE_1.MANTISSA_DECIMAL.toFixed(3),
  MANTISSA_2: FLOAT_8BIT_EXAMPLES.EXAMPLE_2.MANTISSA_DECIMAL.toFixed(3),
} as const;
