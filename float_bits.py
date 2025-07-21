import struct
import math

def float_to_bits(f):
    """Convert a float to its 32-bit IEEE 754 representation"""
    # Pack the float as a 32-bit IEEE 754 format
    packed = struct.pack('!f', f)
    # Unpack as a 32-bit unsigned integer
    bits_int = struct.unpack('!I', packed)[0]
    # Convert to binary string (32 bits)
    bits_str = format(bits_int, '032b')
    return bits_str

def analyze_float_bits(f):
    """Analyze the IEEE 754 representation of a float"""
    bits = float_to_bits(f)
    
    # Extract components
    sign_bit = bits[0]
    exponent_bits = bits[1:9]
    mantissa_bits = bits[9:32]
    
    # Decode values
    sign = int(sign_bit)
    exponent_raw = int(exponent_bits, 2)
    exponent_biased = exponent_raw - 127 if exponent_raw != 0 else -126
    mantissa_raw = int(mantissa_bits, 2)
    
    print(f"Float: {f}")
    print(f"32-bit representation: {bits}")
    print(f"Sign bit (1):     {sign_bit}")
    print(f"Exponent (8):     {exponent_bits} (raw: {exponent_raw}, biased: {exponent_biased})")
    print(f"Mantissa (23):    {mantissa_bits} (raw: {mantissa_raw})")
    print()
    
    return {
        'bits': bits,
        'sign': sign_bit,
        'exponent': exponent_bits,
        'mantissa': mantissa_bits
    }

if __name__ == "__main__":
    # Analyze pi
    pi_result = analyze_float_bits(math.pi)
    
    # Also analyze a few other values for reference
    print("=" * 50)
    analyze_float_bits(1.0)
    analyze_float_bits(2.0)
    analyze_float_bits(0.5)