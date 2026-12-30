set(AIDE_REPO_ROOT "${CMAKE_CURRENT_LIST_DIR}/../../../../..")
set(AIDE_GHOSTTY_JNILIBS "${AIDE_REPO_ROOT}/apps/mobile/modules/aide-terminal/android/src/main/jniLibs")

add_library(aide-ghostty-vt SHARED IMPORTED)
set_target_properties(
  aide-ghostty-vt
  PROPERTIES IMPORTED_LOCATION "${AIDE_GHOSTTY_JNILIBS}/${ANDROID_ABI}/libghostty-vt.so"
)

target_include_directories(
  AideTerminal
  PRIVATE "${AIDE_REPO_ROOT}/native/libghostty-vt/include"
)

target_link_libraries(AideTerminal aide-ghostty-vt log)

# AideTerminal is linked into NitroUIRuntime as a STATIC archive without --whole-archive,
# so lld drops AideTerminalJni.cpp.o because its Java_* JNI exports are only resolved via dlsym.
target_sources(
  NitroUIRuntime
  PRIVATE "${CMAKE_CURRENT_LIST_DIR}/src/main/cpp/AideTerminalJni.cpp"
)
target_include_directories(
  NitroUIRuntime
  PRIVATE "${AIDE_REPO_ROOT}/native/libghostty-vt/include"
)
target_link_libraries(NitroUIRuntime PRIVATE aide-ghostty-vt log)
