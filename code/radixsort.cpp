#include <vector>

template <class T> void radixsort_step(std::vector<T> &a, int shift, int chunk) {
	size_t N = a.size();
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

template<class T, unsigned int step> void radixsort(std::vector<T> &a, size_t M) {
	//constexpr int step = 16; // Use 2^16 as the base.
	constexpr int passes = (sizeof(T) * 8 + step - 1) / step; // The number of passes needed so that all bits of the are processed.
	for (int i = 0; i < passes; i++) {
		radixsort_step(a, i * step, step);
	}
}

template<class T> void radixsort16(std::vector<T> &a, size_t M) {
	return radixsort<T, 16>(a, M);
}

template<class T> void radixsort11(std::vector<T> &a, size_t M) {
	return radixsort<T, 11>(a, M);
}

template<class T> void radixsort8(std::vector<T> &a, size_t M) {
	return radixsort<T, 8>(a, M);
}

template<class T> void radixsort4(std::vector<T> &a, size_t M) {
	return radixsort<T, 4>(a, M);
}
