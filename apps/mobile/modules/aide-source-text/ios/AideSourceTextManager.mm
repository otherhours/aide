#import <React/RCTUIManager.h>
#import <React/RCTViewManager.h>

@interface AideSourceTextManager : RCTViewManager
@end

@implementation AideSourceTextManager

RCT_EXPORT_MODULE(AideSourceText)

- (UIView *)view {
  return [[UIView alloc] init];
}

@end

@interface AideSourceTextRunManager : RCTViewManager
@end

@implementation AideSourceTextRunManager

RCT_EXPORT_MODULE(AideSourceTextRun)

- (UIView *)view {
  return nil;
}

@end
