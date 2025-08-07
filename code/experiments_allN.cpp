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
	for (int x = 4; x <= 1e9; x = x * 1.2 + 1) {
		test_once<uint32_t>(x);
	}
}
