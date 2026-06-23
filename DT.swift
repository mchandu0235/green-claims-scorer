

enum BodyFontMetrics {
    /// iOS default Dynamic Type setting (Settings → Display & Brightness → Text Size, middle).
    static let baseCategory: UIContentSizeCategory = .large

    static var baseBodyPointSize: CGFloat {
        let traits = UITraitCollection(preferredContentSizeCategory: baseCategory)
        return UIFont.preferredFont(forTextStyle: .body, compatibleWith: traits).pointSize
    }

    static var currentBodyPointSize: CGFloat {
        UIFont.preferredFont(forTextStyle: .body).pointSize
    }

    /// Scale relative to base body. 1.0 at default size, >1 when user increases text size.
    static var currentScale: CGFloat {
        let base = baseBodyPointSize
        guard base > 0 else { return 1 }
        return currentBodyPointSize / base
    }
}



enum DynamicTypeScriptStrategy: String, CaseIterable, Identifiable {
    /// `html { font-size: currentBodyPx }` — rem/em/% scale, px does not.
    case remRoot

    /// Walk DOM, scale inline `font-size` only. px + rem. MutationObserver for React.
    case fontSizeWalker

    /// rem root + `-webkit-text-size-adjust` multiplier for px text (experimental).
    case remRootPlusTextAdjust

    var id: String { rawValue }

    var title: String {
        switch self {
        case .remRoot: "1. Rem Root"
        case .fontSizeWalker: "2. Font-Size Walker"
        case .remRootPlusTextAdjust: "3. Rem + Text Adjust"
        }
    }

    var summary: String {
        switch self {
        case .remRoot:
            "Size only on html. rem/em/% yes, px no. Family unchanged."
        case .fontSizeWalker:
            "Scales font-size on each element. px + rem. Family unchanged."
        case .remRootPlusTextAdjust:
            "Rem root + WebKit text-size-adjust. Test px behavior."
        }
    }
}



enum DynamicTypeWebBridge {
    static func userScripts(
        strategy: DynamicTypeScriptStrategy,
        scale: CGFloat,
        currentBodyPx: CGFloat
    ) -> [WKUserScript] {
        switch strategy {
        case .remRoot:
            return [startScript(source: remRootCSS(currentBodyPx: currentBodyPx))]
        case .fontSizeWalker:
            return [endScript(source: fontSizeWalkerJS(scale: scale))]
        case .remRootPlusTextAdjust:
            return [startScript(source: remRootPlusTextAdjustCSS(scale: scale, currentBodyPx: currentBodyPx))]
        }
    }

    // MARK: - Strategy 1: Rem root (font-size only, no font-family)

    private static func remRootCSS(currentBodyPx: CGFloat) -> String {
        let bodyPx = currentBodyPx > 0 ? currentBodyPx : 17
        return """
        (function () {
          var style = document.createElement('style');
          style.id = 'dt-rem-root';
          style.textContent = 'html { font-size: \(bodyPx)px; }';
          (document.head || document.documentElement).appendChild(style);
        })();
        """
    }

    // MARK: - Strategy 2: Font-size walker (px + rem, font-family untouched)

    private static func fontSizeWalkerJS(scale: CGFloat) -> String {
        """
        (function () {
          var SCALE = \(scale);
          var MARK = 'data-dt-walker';
          var MEDIA = {
            IMG:1, SVG:1, VIDEO:1, CANVAS:1, PICTURE:1, OBJECT:1, EMBED:1, IFRAME:1,
            PATH:1, CIRCLE:1, RECT:1, G:1, USE:1
          };
          var design = new WeakMap();
          var applying = false;
          var scheduled = false;

          function isMedia(el) {
            if (!el || el.nodeType !== 1) return true;
            if (MEDIA[el.tagName]) return true;
            if (el.closest && el.closest('svg')) return true;
            return el.getAttribute('role') === 'img';
          }

          function clearBridge(el) {
            if (el.getAttribute(MARK) !== '1') return;
            el.style.removeProperty('font-size');
            el.removeAttribute(MARK);
          }

          function readDesignPx(el) {
            clearBridge(el);
            var px = parseFloat(getComputedStyle(el).fontSize);
            return isFinite(px) && px > 0 ? px : null;
          }

          function applyEl(el) {
            if (isMedia(el)) return;

            var base = design.get(el);
            if (base === undefined) {
              base = readDesignPx(el);
              if (base === null) return;
              design.set(el, base);
            }

            if (Math.abs(SCALE - 1) < 0.001) {
              clearBridge(el);
              design.delete(el);
              return;
            }

            el.style.setProperty('font-size', (base * SCALE) + 'px', 'important');
            el.setAttribute(MARK, '1');
          }

          function walk(el) {
            if (!el || el.nodeType !== 1) return;
            applyEl(el);
            for (var i = 0; i < el.children.length; i++) walk(el.children[i]);
          }

          function applyAll() {
            if (!document.documentElement) return;
            applying = true;
            walk(document.documentElement);
            applying = false;
          }

          function invalidate(el) {
            if (!el || el.nodeType !== 1) return;
            clearBridge(el);
            design.delete(el);
            for (var i = 0; i < el.children.length; i++) invalidate(el.children[i]);
          }

          function schedule() {
            if (scheduled) return;
            scheduled = true;
            requestAnimationFrame(function () {
              scheduled = false;
              applyAll();
            });
          }

          function boot() {
            applyAll();
            if (!window.MutationObserver) return;
            new MutationObserver(function (records) {
              if (applying) return;
              var run = false;
              for (var i = 0; i < records.length; i++) {
                var r = records[i];
                if (r.type === 'childList' && r.addedNodes.length) {
                  for (var j = 0; j < r.addedNodes.length; j++) {
                    if (r.addedNodes[j].nodeType === 1) invalidate(r.addedNodes[j]);
                  }
                  run = true;
                }
                if (r.type === 'attributes' && (r.attributeName === 'style' || r.attributeName === 'class')) {
                  invalidate(r.target);
                  run = true;
                }
              }
              if (run) schedule();
            }).observe(document.documentElement, {
              childList: true, subtree: true, attributes: true,
              attributeFilter: ['style', 'class']
            });
          }

          if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', boot);
          } else {
            boot();
          }
        })();
        """
    }

    // MARK: - Strategy 3: Rem root + text-size-adjust (experimental px help)

    private static func remRootPlusTextAdjustCSS(scale: CGFloat, currentBodyPx: CGFloat) -> String {
        let bodyPx = currentBodyPx > 0 ? currentBodyPx : 17
        let adjust = max(scale, 0.01) * 100
        return """
        (function () {
          var style = document.createElement('style');
          style.id = 'dt-rem-adjust';
          style.textContent =
            'html {' +
            '  font-size: \(bodyPx)px;' +
            '  -webkit-text-size-adjust: \(adjust)%;' +
            '  text-size-adjust: \(adjust)%;' +
            '}';
          (document.head || document.documentElement).appendChild(style);
        })();
        """
    }

    // MARK: - Helpers

    private static func startScript(source: String) -> WKUserScript {
        WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true)
    }

    private static func endScript(source: String) -> WKUserScript {
        WKUserScript(source: source, injectionTime: .atDocumentEnd, forMainFrameOnly: true)
    }
}
