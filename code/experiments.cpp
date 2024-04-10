#include <assert.h>
#include <algorithm>
#include <chrono>
#include <limits>
#include <random>
#include <vector>
#include <stdio.h>

double current_timestamp() {
	return std::chrono::duration_cast<std::chrono::microseconds>(std::chrono::high_resolution_clock::now().time_since_epoch()).count() * 1e-6;
}

const size_t N = 1 << 24;

std::mt19937_64 generator(42);

template<class T> void fill(std::vector<T> &a) {
	std::uniform_int_distribution<T> distribution(0, std::numeric_limits<T>::max());
	for (int i = 0; i < N; i++)
		a[i] = distribution(generator);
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

template<class T> void qsort_fn(std::vector<T> &a) {
	std::sort(a.begin(), a.end());
}

template<class T> void countsort_fn(std::vector<T> &a) {
	constexpr T M = std::numeric_limits<T>::max;
	std::vector<int> cnt(M);
	for (auto x : a)
		cnt[x]++;
	for (int i = 0, j = 0; i < M; i++) {
		int x = cnt[i];
		while (x--)
			a[j++] = i;
	}
}

template <class T> void radixsort_step(std::vector<T> &a, int shift, int chunk) {
	unsigned m = 1 << chunk;
	std::vector<unsigned> cnt(m);
	std::vector<T> a_copy(N);
	for (int i = 0; i < N; i++) {
		auto x = a[i];
		unsigned key = (x >> shift) & (m - 1);
		cnt[key]++;
		a_copy[i] = x;
	}

	unsigned prefix_sum = 0;
	for (auto &current: cnt) {
		auto was = current;
		current = prefix_sum;
		prefix_sum += was;
	}

	for (auto x: a_copy) {
		int key = (x >> shift) & (m - 1);
		a[cnt[key]++] = x;
	}
}

template<size_t step, size_t passes, class T> void radixsort_fn(std::vector<T> &a) {
	for (int i = 0; i < passes; i++) {
		radixsort_step(a, i * step, step);
	}
}

template<class T> void test_once() {
	constexpr auto radixsort_step_size = 16; // Run radixsort with base 2^16
	std::vector<T> a(N);
	constexpr auto radixsort_steps = sizeof(T) * 8 / radixsort_step_size;
	printf("Quicksort:  %lf\n", measure(qsort_fn, a));
	printf("Radix sort: %lf\n", measure(radixsort_fn<radixsort_step_size, radixsort_steps>, a));
}

#define TEST(T) printf("Testing with %d-bit integers:\n", sizeof(T) * 8); test_once<T>(); putchar('\n');

int main(void) {
	TEST(unsigned short);
	TEST(unsigned);
	TEST(unsigned long long);
	TEST(unsigned __int128);
}
