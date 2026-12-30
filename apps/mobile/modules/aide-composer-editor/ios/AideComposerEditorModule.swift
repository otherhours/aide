import ExpoModulesCore
import UIKit

enum AideComposerClipboard {
  static let fragmentType = "app.aide.context-fragment"

  // Pasted thread links become chips in JS; packages/shared/src/threadLinks.ts parses them.
  static func hasThreadLink(_ text: String) -> Bool {
    text.contains("aide-thread://v2/") || text.contains("https://aide.invalid/threads/")
  }

  private static func filteredFragment(for text: String, fragment: String) -> (encoded: Data, attribute: String)? {
    guard let data = fragment.data(using: .utf8),
          var payload = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
          let records = payload["records"] as? [[String: Any]] else {
      return nil
    }
    var selected = records.filter { record in
      guard let id = record["contextId"] as? String else { return false }
      return text.contains("/\(id))")
    }
    let screenshots = Set(selected.compactMap { $0["screenshotContextId"] as? String })
    selected.append(contentsOf: records.filter { screenshots.contains($0["contextId"] as? String ?? "") && !text.contains("/\($0["contextId"] as? String ?? ""))") })
    payload["records"] = selected
    guard !selected.isEmpty,
          let encoded = try? JSONSerialization.data(withJSONObject: payload),
          let raw = String(data: encoded, encoding: .utf8) else {
      return nil
    }
    let attribute = raw.addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? ""
    return (encoded: encoded, attribute: attribute)
  }

  private static func hasContextFragmentAttribute(_ html: String) -> Bool {
    html.range(
      of: #"^(?:\s*<!DOCTYPE[^>]*>)?\s*<(?:html|div|pre)\b[^>]*\bdata-aide-context-fragment=(?:"[^"]+"|'[^']+')"#,
      options: [.regularExpression, .caseInsensitive]
    ) != nil
  }

  private static func htmlWithFragment(_ existingHtml: String?, text: String, attribute: String) -> Data {
    if let html = existingHtml, !html.isEmpty {
      if hasContextFragmentAttribute(html) {
        return Data(html.utf8)
      }
      if let range = html.range(of: #"<html(?=[\s>])"#, options: [.regularExpression, .caseInsensitive]) {
        var updated = html
        updated.replaceSubrange(range, with: "\(html[range]) data-aide-context-fragment=\"\(attribute)\"")
        return Data(updated.utf8)
      }
      return Data("<div data-aide-context-fragment=\"\(attribute)\">\(html)</div>".utf8)
    }
    let escaped = text.replacingOccurrences(of: "&", with: "&amp;").replacingOccurrences(of: "<", with: "&lt;").replacingOccurrences(of: ">", with: "&gt;")
    return Data("<pre data-aide-context-fragment=\"\(attribute)\">\(escaped)</pre>".utf8)
  }

  static func write(text: String, fragment: String) {
    var items: [String: Any] = ["public.utf8-plain-text": text]
    if let filtered = filteredFragment(for: text, fragment: fragment) {
      items[fragmentType] = filtered.encoded
      items["public.html"] = htmlWithFragment(nil, text: text, attribute: filtered.attribute)
    }
    UIPasteboard.general.items = [items]
  }

  static func attach(text: String, fragment: String, expectedText: String? = nil) {
    guard let filtered = filteredFragment(for: text, fragment: fragment) else { return }
    let board = UIPasteboard.general
    guard board.string == (expectedText ?? text) else { return }
    var items = board.items.first ?? ["public.utf8-plain-text": text]
    items["public.utf8-plain-text"] = text
    let existingHtml: String?
    if let htmlData = items["public.html"] as? Data {
      existingHtml = String(data: htmlData, encoding: .utf8)
    } else if let htmlString = items["public.html"] as? String {
      existingHtml = htmlString
    } else {
      existingHtml = nil
    }
    items[fragmentType] = filtered.encoded
    items["public.html"] = htmlWithFragment(existingHtml, text: text, attribute: filtered.attribute)
    board.items = [items]
  }

  static func read() -> [String: String] {
    let board = UIPasteboard.general
    return [
      "text": board.string ?? "",
      "fragment": board.data(forPasteboardType: fragmentType).flatMap { String(data: $0, encoding: .utf8) } ?? "",
      "html": board.data(forPasteboardType: "public.html").flatMap { String(data: $0, encoding: .utf8) } ?? "",
    ]
  }
}

@ExpoModule("AideComposerEditor")
public class AideComposerEditorModule: Module {
  // UIPasteboard is main-thread only, so the member is main-actor isolated.
  @JS
  @MainActor
  func writeContextClipboard(text: String, fragment: String) async {
    AideComposerClipboard.write(text: text, fragment: fragment)
  }

  @JS
  @MainActor
  func attachContextClipboard(text: String, fragment: String, expectedText: String?) async {
    AideComposerClipboard.attach(text: text, fragment: fragment, expectedText: expectedText)
  }

  public func definition() -> ModuleDefinition {
    View(AideComposerEditorView.self) {
      Prop("controlledDocumentJson") { (view: AideComposerEditorView, documentJson: String) in
        view.setControlledDocumentJson(documentJson)
      }
      Prop("themeJson") { (view: AideComposerEditorView, themeJson: String) in
        view.setThemeJson(themeJson)
      }
      Prop("clipboardFragment") { (view: AideComposerEditorView, fragment: String) in
        view.setClipboardFragment(fragment)
      }
      Prop("placeholder") { (view: AideComposerEditorView, placeholder: String) in
        view.setPlaceholder(placeholder)
      }
      Prop("placeholderHint") { (view: AideComposerEditorView, placeholderHint: String) in
        view.setPlaceholderHint(placeholderHint)
      }
      Prop("fontFamily") { (view: AideComposerEditorView, fontFamily: String) in
        view.setFontFamily(fontFamily)
      }
      Prop("fontSize") { (view: AideComposerEditorView, fontSize: Double) in
        view.setFontSize(CGFloat(fontSize))
      }
      Prop("lineHeight") { (view: AideComposerEditorView, lineHeight: Double) in
        view.setLineHeight(CGFloat(lineHeight))
      }
      Prop("contentInsetVertical") { (view: AideComposerEditorView, contentInsetVertical: Double) in
        view.setContentInsetVertical(CGFloat(contentInsetVertical))
      }
      Prop("editable") { (view: AideComposerEditorView, editable: Bool) in
        view.setEditable(editable)
      }
      Prop("readOnly") { (view: AideComposerEditorView, readOnly: Bool) in
        view.setReadOnly(readOnly)
      }
      Prop("scrollEnabled") { (view: AideComposerEditorView, scrollEnabled: Bool) in
        view.setScrollEnabled(scrollEnabled)
      }
      Prop("autoFocus") { (view: AideComposerEditorView, autoFocus: Bool) in
        view.setAutoFocus(autoFocus)
      }
      Prop("autoCorrect") { (view: AideComposerEditorView, autoCorrect: Bool) in
        view.setAutoCorrect(autoCorrect)
      }
      Prop("spellCheck") { (view: AideComposerEditorView, spellCheck: Bool) in
        view.setSpellCheck(spellCheck)
      }
      Prop("submitTitle") { (view: AideComposerEditorView, title: String) in
        view.setSubmitTitle(title)
      }
      Prop("alternateSubmitTitle") { (view: AideComposerEditorView, title: String) in
        view.setAlternateSubmitTitle(title)
      }
      Prop("enterBehavior") { (view: AideComposerEditorView, behavior: String) in
        view.setEnterBehavior(behavior)
      }
      Prop("textPasteThresholdBytes") { (view: AideComposerEditorView, threshold: Int) in
        view.setTextPasteThresholdBytes(threshold)
      }
      Prop("maxInputChars") { (view: AideComposerEditorView, maxInputChars: Int) in
        view.setMaxInputChars(maxInputChars)
      }

      Events(
        "onComposerChange",
        "onComposerSelectionChange",
        "onComposerFocus",
        "onComposerBlur",
        "onComposerSubmit",
        "onComposerPasteImages",
        "onComposerPasteImagesPending",
        "onComposerContextPress",
        "onComposerPasteContext",
        "onComposerPasteText",
        "onComposerContentSizeChange"
      )

      AsyncFunction("focus") { (view: AideComposerEditorView) in
        view.focusEditor()
      }
      AsyncFunction("blur") { (view: AideComposerEditorView) in
        view.blurEditor()
      }
      AsyncFunction("setSelection") { (view: AideComposerEditorView, start: Int, end: Int) in
        view.setSelection(start: start, end: end)
      }
      AsyncFunction("readState") { (view: AideComposerEditorView) -> [String: Any] in
        view.readState()
      }
    }
  }
}
