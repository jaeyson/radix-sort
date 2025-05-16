#include "experiments.h"
#include "radixsort.cpp"

template<class T> void test_once(size_t N) {
	std::vector<T> a(N);
	std::cout << N << "\t" << sizeof(T) * 8 << "\tstd\t" << measure(stdsort, a) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\tradix16\t" << measure(radixsort16, a) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\tradix11\t" << measure(radixsort11, a) << std::endl;
}

#define TEST(T, N) std::cout << "Testing with " << sizeof(T) * 8 << "-bit integers and N=" << N << ":" << std::endl; test_once<T>(N); std::cout << std::endl;

int main(void) {
	for (int i = 10; i <= 28; i++) {
		size_t N = 1 << i;
		test_once<uint32_t>(N);
	}
}
