#include "experiments.h"
#include "countsort.cpp"

template<class T> void test_once(size_t N, int b, bool print=true) {
	size_t M = 1ULL << b;
	std::vector<T> a(N);
	if (!print)
		return;
	std::cout << N << "\t" << sizeof(T) * 8 << "\t" << b << "\tstd\t" << measure(stdsort, a, M) << std::endl;
	std::cout << N << "\t" << sizeof(T) * 8 << "\t" << b << "\tcount\t" << measure(countsort, a, M) << std::endl;
}

int main(void) {
	for (int i = 0; i < 5; i++)
		test_once<uint32_t>(10000000, 16, false);
	for (int i = 1; i <= 8; i++) {
		test_once<uint32_t>(10000000, i);
	}
}
