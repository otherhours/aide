#pragma once

#include <AideHighlights/HybridAideHighlightsSpec.hpp>

namespace margelo::nitro::app::aidehighlights {

class HybridAideHighlights : public HybridAideHighlightsSpec {
public:
  HybridAideHighlights() = default;

  std::optional<ArrayBuffer> tokenize(const std::string& source, double language) override;
};

} // namespace margelo::nitro::app::aidehighlights
