#pragma once

#include <react/renderer/components/AideSourceTextSpec/EventEmitters.h>
#include <react/renderer/components/AideSourceTextSpec/Props.h>
#include <react/renderer/components/AideSourceTextSpec/States.h>
#include <react/renderer/components/view/ConcreteViewShadowNode.h>

namespace facebook::react {
extern const char AideSourceTextRunComponentName[];

using AideSourceTextRunShadowNode =
    ConcreteViewShadowNode<AideSourceTextRunComponentName, AideSourceTextRunProps,
                           AideSourceTextRunEventEmitter, AideSourceTextRunState>;
} // namespace facebook::react
