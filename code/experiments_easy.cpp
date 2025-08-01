#include "experiments.h"
#include "radixsort.cpp"

template<class T> void test_once(size_t N) {
	std::cout << N << "\t" << sizeof(T) * 8 << "\tstd\t" << measure<T>(stdsort, N) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\tradix16\t" << measure<T>(radixsort16, N) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\tradix11\t" << measure<T>(radixsort11, N) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\tradix8\t" << measure<T>(radixsort8, N) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\tradix4\t" << measure<T>(radixsort4, N) << std::endl;
}

int main(void) {
	for (int i = 6; i <= 30; i++) {
		size_t N = 1 << i;
		test_once<uint32_t>(N);
	}
}
