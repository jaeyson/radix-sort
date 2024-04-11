#include <assert.h>
#include <algorithm>
#include <chrono>
#include <iostream>
#include <random>
#include <stdint.h>
#include "radixsort.cpp"

double current_timestamp() {
	return std::chrono::duration_cast<std::chrono::microseconds>(std::chrono::high_resolution_clock::now().time_since_epoch()).count() * 1e-6;
}

const size_t N = 1 << 24;

std::mt19937_64 generator(42);

template<class T> void fill(std::vector<T> &a) {
	std::uniform_int_distribution<T> distribution(0, std::numeric_limits<T>::max());
	for (auto &x: a)
		x = distribution(generator);
}

template<class T> double measure(void (*sort_fn)(std::vector<T> &), std::vector<T> &a) {
	double dur = 0;
	int i = 0;
	for (; dur < 1; i++) {
		fill(a);
		double start = current_timestamp();
		sort_fn(a);
		dur += current_timestamp() - start;
		assert(std::is_sorted(a.begin(), a.end()));
	}
	return dur / i;
}

template<class T> void stdsort(std::vector<T> &a) {
	std::sort(a.begin(), a.end());
}

template<class T> void test_once() {
	std::vector<T> a(N);
	std::cout << "Std sort:   " << measure(stdsort, a) << std::endl;
	std::cout << "Radix sort: " << measure(radixsort, a) << std::endl;
}

#define TEST(T) std::cout << "Testing with " << sizeof(T) * 8 << "-bit integers:" << std::endl; test_once<T>(); std::cout << std::endl;

int main(void) {
	TEST(uint8_t);
	TEST(uint16_t);
	TEST(uint32_t);
	TEST(uint64_t);
	TEST(__uint128_t);
}
