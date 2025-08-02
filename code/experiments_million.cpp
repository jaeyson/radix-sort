#include "experiments.h"
#include "countsort.cpp"
#include "radixsort.cpp"

template<class T> void test_once(size_t N, int b) {
	size_t M = 1ULL << b;
	std::cout << N << "\t" << sizeof(T) * 8 << "\t" << b << "\tstd\t" << measure<T>(stdsort, N, M) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\t" << b << "\tradix8\t" << measure<T>(radixsort8, N, M) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\t" << b << "\tradix11\t" << measure<T>(radixsort11, N, M) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\t" << b << "\tradix16\t" << measure<T>(radixsort16, N, M) << std::endl;
}

int main(void) {
	for (int i = 0; i < 10; i++) {
		test_once<uint32_t>(10000000, 32);
	}
}
