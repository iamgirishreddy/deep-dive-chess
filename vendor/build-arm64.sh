set -e
cd "$(dirname "$0")"
until unzip -Z1 ndk.zip >/dev/null 2>&1; do if grep -q 'curl:' ndk.log; then cat ndk.log;exit 1;fi;sleep 12;done
unzip -qo ndk.zip '*/toolchains/llvm/prebuilt/linux-x86_64/*'
unzip -qo blas.zip
unzip -qo ../leela/lc0-source.zip
unzip -qo ../leela/common-src.zip
cp -r lczero-common-*/. lc0-0.32.1/libs/lczero-common
export PATH="$PWD/packages/bin:$PWD/android-ndk-r28c/toolchains/llvm/prebuilt/linux-x86_64/bin:$PATH" PYTHONPATH="$PWD/packages"
base=$PWD
cd lc0-0.32.1
printf '#define DEFAULT_MAX_PREFETCH 0\n#define DEFAULT_TASK_WORKERS 0\n' >params_override.h
sed "s/'-llog'/'-Wl,-z,max-page-size=16384', '-llog'/" cross-files/aarch64-linux-android > android72
meson setup arm64-v8a --buildtype release -Doptimization=2 -Dgtest=false -Dopenblas_include="$base/android-aarch64/include" -Dopenblas_libdirs="$base/android-aarch64/lib" -Dembed=false -Ddefault_library=static --cross-file android72
ninja -C arm64-v8a -j3 lc0
llvm-strip arm64-v8a/lc0
readelf -lW arm64-v8a/lc0 |grep LOAD
