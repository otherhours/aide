set(AideH_LEXER "${CMAKE_CURRENT_LIST_DIR}/../lexer")

add_library(AideHighlightsLexer STATIC
  "${AideH_LEXER}/aide_highlights.c"
  "${AideH_LEXER}/Vendor/highlights/highlights.c"
  "${AideH_LEXER}/Vendor/wasm2c/wasm-rt-impl.c"
  "${AideH_LEXER}/Vendor/wasm2c/wasm-rt-mem-impl.c"
)

set_target_properties(AideHighlightsLexer PROPERTIES
  C_STANDARD 99
  C_EXTENSIONS ON
)

target_include_directories(AideHighlightsLexer
  PUBLIC "${AideH_LEXER}/include"
  PRIVATE
    "${AideH_LEXER}"
    "${AideH_LEXER}/Vendor"
    "${AideH_LEXER}/Vendor/highlights"
    "${AideH_LEXER}/Vendor/wasm2c"
)

# Plain malloc memory with explicit bounds checks: no guard-page signal handlers competing with ART.
target_compile_definitions(AideHighlightsLexer PRIVATE
  WASM_RT_USE_MMAP=0
  WASM_RT_MEMCHECK_BOUNDS_CHECK=1
  WASM_RT_SKIP_SIGNAL_RECOVERY=1
)

# Generated lexers are several times slower unoptimized, so Debug builds use -O2 too.
target_compile_options(AideHighlightsLexer PRIVATE -O2)

target_link_libraries(AideHighlights AideHighlightsLexer)
