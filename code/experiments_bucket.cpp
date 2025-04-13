#include "experiments.h"
#include "countsort.cpp"

template<class T> void test_once(size_t N, int b) {
	size_t M = 1ULL << b;
	std::vector<T> a(N);
	std::cout << N << "\t" << sizeof(T) * 8 << "\t" << b << "\tstd\t" << measure(stdsort, a, M) << std::endl;
//	std::cout << N << "\t" << sizeof(T) * 8 << "\t" << b << "\tcount\t" << measure(countsort, a, M) << std::endl;
}

#define TEST(T, N, b) test_once<T>(N, b)

int main(void) {
	for (int i = 8; i <= 32; i++) {
		TEST(uint32_t, 10000000, i);
	}
}
