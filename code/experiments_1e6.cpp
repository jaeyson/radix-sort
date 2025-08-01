#include "experiments.h"
#include "countsort.cpp"
#include "radixsort.cpp"

template<class T> void test_once(size_t N, int b) {
	size_t M = 1ULL << b;
	std::vector<T> a(N);
	std::cout << N << "\t" << sizeof(T) * 8 << "\t" << b << "\tstd\t" << measure(stdsort, a, M) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\t" << b << "\tradix8\t" << measure(radixsort8, a, M) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\t" << b << "\tradix11\t" << measure(radixsort11, a, M) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\t" << b << "\tradix16\t" << measure(radixsort16, a, M) << std::endl;
}

int main(void) {
	for (int i = 0; i < 10; i++) {
		test_once<uint32_t>(10000000, 32);
	}
}
