// TODO: right now broken, but nevertheless slightly slower than std::sort
#include <vector>

template<class T> void quicksort(T *A, size_t n) {
	if (n <= 1)
		return;
	int x = A[0];
	int i = -1;
	int j = n + 1;
	while (1) {
		do i++; while (A[i] < x);
		do j--; while (A[j] > x);
		if (i >= j)
			break;
		std::swap(A[i], A[j]);
	}
	quicksort(A, j);
	quicksort(A + j + 1, n - j - 1);
}

template<class T> void quicksort(std::vector<T> &a, size_t M = 0) {
	quicksort(a.data(), a.size());
}
