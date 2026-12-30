#pragma once

#include "HybridAideHighlightsSpec.hpp"

namespace margelo::nitro::aidehighlights {

class HybridAideHighlights : public HybridAideHighlightsSpec {
public:
  HybridAideHighlights() : HybridObject(TAG) {}

  std::optional<std::shared_ptr<ArrayBuffer>> tokenize(SourceText source,
                                                       double language) override;
};

} // namespace margelo::nitro::aidehighlights
