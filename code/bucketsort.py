def bucketsort(array):
    # Create buckets:
    buckets = [[] for _ in range(10)]
    # Put items into buckets:
    for item in array:
        buckets[item].append(item)
    out = []
    # Iterate over buckets and empty them:
    for bucket in buckets:
        for item in bucket:
            out.append(item)
    return out
