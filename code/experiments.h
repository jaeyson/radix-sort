#include <assert.h>
#include <algorithm>
#include <chrono>
#include <iostream>
#include <limits>
#include <random>
#include <stdint.h>

double current_timestamp() {
	return std::chrono::duration_cast<std::chrono::microseconds>(std::chrono::high_resolution_clock::now().time_since_epoch()).count() * 1e-6;
}

std::mt19937_64 generator(42);

template<class T> void fill(std::vector<T> &a, size_t M = std::numeric_limits<T>::max()) {
	std::uniform_int_distribution<T> distribution(0, M - 1);
	for (auto &x: a)
		x = distribution(generator);
}

template<class T> double measure(void (*sort_fn)(std::vector<T> &, size_t), std::vector<T> &a, size_t M = std::numeric_limits<T>::max()) {
	double dur = 0;
	int i = 0;
	for (; dur < 1; i++) {
		fill(a, M);
		double start = current_timestamp();
		sort_fn(a, M);
		dur += current_timestamp() - start;
		assert(std::is_sorted(a.begin(), a.end()));
	}
	return dur / i;
}

template<class T> void stdsort(std::vector<T> &a, size_t M) {
	std::sort(a.begin(), a.end());
}
