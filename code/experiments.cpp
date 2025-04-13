#include "experiments.h"
#include "radixsort.cpp"

template<class T> void test_once(size_t N) {
	std::vector<T> a(N);
	std::cout << N << "\t" << sizeof(T) * 8 << "\tstd\t" << measure(stdsort, a) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\tradix\t" << measure(radixsort, a) << std::endl;
}

#define TEST(T, N) std::cout << "Testing with " << sizeof(T) * 8 << "-bit integers and N=" << N << ":" << std::endl; test_once<T>(N); std::cout << std::endl;

int main(void) {
	for (int i = 13; i <= 24; i++) {
		size_t N = 1 << i;
		TEST(uint8_t, N);
		TEST(uint16_t, N);
		TEST(uint32_t, N);
		TEST(uint64_t, N);
		TEST(__uint128_t, N);
	}
}
