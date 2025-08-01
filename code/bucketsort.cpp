#include <vector>

template <class T> void bucketsort(std::vector<T> &a, size_t M) {
	size_t N = a.size();
	std::vector<unsigned> cnt(M);
	std::vector<T> a_copy(N);
	for (int i = 0; i < N; i++) {
		auto x = a[i];
		cnt[x]++;
		a_copy[i] = x;
	}

	unsigned prefix_sum = 0;
	for (auto &current: cnt) {
		auto was = current;
		current = prefix_sum;
		prefix_sum += was;
	}

	for (auto x: a_copy) {
		a[cnt[x]++] = x;
	}
}
