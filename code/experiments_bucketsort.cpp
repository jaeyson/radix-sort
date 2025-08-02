#include "experiments.h"
#include "countsort.cpp"
#include "bucketsort.cpp"

template<class T> void test_once(size_t N, int b) {
	size_t M = 1ULL << b;
	std::cout << N << "\t" << sizeof(T) * 8 << "\t" << b << "\tstd\t" << measure<T>(stdsort, N, M) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\t" << b << "\tcount\t" << measure<T>(countsort, N, M) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\t" << b << "\tbucket\t" << measure<T>(bucketsort, N, M) << std::endl;
}

int main(void) {
	for (int i = 0; i < 10; i++) {
		test_once<uint8_t>(10000000, 8);
		test_once<uint16_t>(10000000, 16);
		test_once<uint32_t>(10000000, 32);
	}
}
