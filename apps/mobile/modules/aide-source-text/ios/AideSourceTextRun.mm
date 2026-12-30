#import "AideSourceTextRun.h"
#import <React/RCTFabricComponentsPlugins.h>
#import "AideSourceTextRunComponentDescriptor.h"
#import <react/renderer/components/AideSourceTextSpec/Props.h>
#import <react/renderer/components/AideSourceTextSpec/RCTComponentViewHelpers.h>

using namespace facebook::react;

@interface AideSourceTextRun () <RCTAideSourceTextRunViewProtocol>

@end

@implementation AideSourceTextRun {
  NSString *_text;
}

+ (ComponentDescriptorProvider)componentDescriptorProvider {
  return concreteComponentDescriptorProvider<
      AideSourceTextRunComponentDescriptor>();
}

- (instancetype)initWithFrame:(CGRect)frame {
  if (self = [super initWithFrame:frame]) {
    static const auto defaultProps =
        std::make_shared<const AideSourceTextRunProps>();
    _props = defaultProps;
  }
  return self;
}

- (void)updateProps:(Props::Shared const &)props
           oldProps:(Props::Shared const &)oldProps {
  const auto &oldViewProps =
      *std::static_pointer_cast<AideSourceTextRunProps const>(_props);
  const auto &newViewProps =
      *std::static_pointer_cast<AideSourceTextRunProps const>(props);

  if (newViewProps.text != oldViewProps.text) {
    NSString *text = [NSString stringWithUTF8String:newViewProps.text.c_str()];
    _text = text;
  }

  [super updateProps:props oldProps:oldProps];
}

+ (BOOL)shouldBeRecycled {
  return NO;
}

Class<RCTComponentViewProtocol> AideSourceTextRunCls(void) {
  return AideSourceTextRun.class;
}

@end
