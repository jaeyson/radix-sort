// Currently broken.
#include <limits>
#include <vector>

template<class T> void countsort(std::vector<T> &a) {
	constexpr unsigned M = std::numeric_limits<T>::max();
	std::vector<int> cnt(M);
	for (auto x : a)
		cnt[x]++;
	for (unsigned i = 0, j = 0; i < M; i++) {
		int x = cnt[i];
		while (x--)
			a[j++] = i;
	}
}

