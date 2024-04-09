#include <assert.h>
#include <algorithm>
#include <vector>
#include <stdio.h>
#include <sys/time.h>

double current_timestamp() {
    struct timeval te; 
    gettimeofday(&te, NULL);
    return te.tv_sec + te.tv_usec*1e-6;
}

using T = __int128;

const size_t N = 10000000;
const T M = ((T)1)<<16;
T *a;

void fill(void) {
	for (int i = 0; i < N; i++)
		a[i] = lrand48() % M;
}

bool sorted(void) {
	for (int i = 0; i < N - 1; i++)
		if (a[i] > a[i + 1])
			return false;
	return true;
}


double measure(void (*sort_fn)(void)) {
	double dur = 0;
	int i = 0;
	for (; dur < 1; i++) {
		fill();
		double start = current_timestamp();
		sort_fn();
		dur += current_timestamp() - start;
		assert(sorted());
	}
	return dur / i;
}

void qsort_fn(void) {
	std::sort(a, a + N);
}

void countsort_fn(void) {
	std::vector<int> c(M);
	for (int i = 0; i < N; i++)
		c[a[i]]++;
	int j = 0;
	for (int i = 0; i < M; i++) {
		int x = c[i];
		while (x--)
			a[j++] = i;
	}
}

void radixsort_step(int shift, int chunk) {
	std::vector<std::vector<int>> c(1 << chunk);
	for (int i = 0; i < N; i++) {
		int x = (a[i] >> shift) & ((1 << chunk) - 1);
		c[x].push_back(a[i]);
	}
	int j = 0;
	for (auto &y: c)
		for (auto x: y)
			a[j++] = x;
}

void radixsort_step2(int shift, int chunk) {
	int m = 1 << chunk;
	std::vector<int> c(m);
	std::vector<int> b(N);
	for (int i = 0; i < N; i++) {
		int d = a[i];
		int x = (d >> shift) & ((1 << chunk) - 1);
		c[x]++;
		b[i] = d;
	}

	int prev = 0;
	for (int i = 0; i < m; i++) {
		int x = c[i];
		c[i] = prev;
		prev += x;
	}

	for (int i = 0; i < N; i++) {
		int d = b[i];
		int x = (d >> shift) & ((1 << chunk) - 1);
		a[c[x]++] = d;
	}
}

void radixsort_fn(void) {
	int step = 0;
	while ((1LL << step) < N)
		step++;
	int shift = 0;
	while ((1LL << shift) <= M && shift < 64) {
		radixsort_step(shift, step);
		shift += step;
	}
}

void radixsort_fn2(void) {
	int step = 0;
	while ((1LL << step) <= N)
		step++;
	int shift = 0;
	while ((1LL << shift) <= M && shift < 64) {
		radixsort_step2(shift, step);
		shift += step;
	}
}

int main(void) {
	a = (T *) malloc(N * sizeof *a);
	printf("%lf\n", measure(qsort_fn));
	//printf("%lf\n", measure(countsort_fn));
	//printf("%lf\n", measure(radixsort_fn));
	printf("%lf\n", measure(radixsort_fn2));
}
