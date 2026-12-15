// Local macOS WebKit smoke test. No persistent profile and no user windows.
import AppKit
import WebKit

@MainActor final class OfflineGame: NSObject, WKNavigationDelegate {
    let view: WKWebView
    let gameURL: URL
    let screenshot: URL
    var finished = false
    init(file: URL, output: URL) {
        gameURL = file
        screenshot = output
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .nonPersistent()
        let errors = """
          window.testErrors = [];
          window.addEventListener('error',e=>window.testErrors.push(String(e.message)));
          window.addEventListener('unhandledrejection',e=>window.testErrors.push(String(e.reason)));
        """
        cfg.userContentController.addUserScript(WKUserScript(source: errors,injectionTime:.atDocumentStart,forMainFrameOnly:true))
        view = WKWebView(frame:NSRect(x:0,y:0,width:1280,height:800), configuration:cfg)
        super.init()
        view.navigationDelegate = self
    }
    func report(_ code: Int32, _ message: String) {
        if finished {return}
        finished = true
        print(message)
        exit(code)
    }
    func run(){
        view.loadFileURL(gameURL,allowingReadAccessTo:gameURL)
        DispatchQueue.main.asyncAfter(deadline:.now()+30) {
            self.report(2, "WebKit timed out")
        }
    }
    func webView(_ webView:WKWebView, didFail navigation:WKNavigation!,withError error:Error) {
        report(1, "Page error \(error.localizedDescription)")
    }
    func webView(_ webView:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error: Error) {
        report(1, "Navigation error \(error.localizedDescription)")
    }
    func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!) {
        DispatchQueue.main.asyncAfter(deadline:.now()+0.85) {
            self.view.takeSnapshot(with:nil){ image,_ in
                if let data=image?.tiffRepresentation,
                   let png=NSBitmapImageRep(data:data)?.representation(using:.png, properties:[:]) {
                    try? png.write(to:self.screenshot)
                }
                self.check()
            }
        }
    }
    func check(){
        let actions = """
        (() => {
          const check=(p,msg)=>{if(!p)throw Error(msg)};
          const q=s=>document.querySelector(s),click=s=>q(s).click();
          const key=code=>document.dispatchEvent(new KeyboardEvent('keydown',{code}));
          const status=()=>document.body.dataset.status;
          const errors=window.testErrors;
          check(document.title==='团子方块'&&status()==='idle','initial state');
          check(document.fonts.check('16px Mochi','团子方块'),'font');
          check(q('#board').width>400,'canvas size');
          const board=q('#board'), pixels=board.getContext('2d').getImageData(0,0,board.width,board.height).data;
          let painted=0;
          for (let i=3;i<pixels.length;i+=4) if (pixels[i]>50)painted++;
          check(painted>board.width*board.height*.09,'board has too few visible cells');
          click('#sound');
          click('#start');check(status()==='playing','start');
          key('ArrowUp');key('Space');key('KeyC');
          check(Number(q('#score').textContent)>0,'classic score');
          click('#pause');check(status()==='paused','pause');
          click('.mode-switch [data-mode=modern]');click('#start');
          for(let i=0;i<4;i++) key('Space');
          check(q('#magic').classList.contains('full'),'charge');
          click('#magic');check(document.querySelectorAll('.spell-card').length===3,'spell menu');
          click('.spell-card');click('#pause');
          click('#wardrobe');check(document.querySelectorAll('.land-card').length===6,'wardrobe');
          click('[data-name=cream]');check(document.body.dataset.skin==='cream','3D switch');
          click('.mode-switch [data-mode=classic]');check(status()==='paused','saved classic');
          click('#resume');check(status()==='playing','resume');
          click('#help');check(q('dialog').open,'help');click('#got-it');
          check(!errors.length,JSON.stringify(errors));
          return 'OK '+navigator.userAgent+' • offline graphics, font, score, hold, resume, magic, skins, help. Errors '+JSON.stringify(errors);
        })()
        """
        view.evaluateJavaScript(actions){ value,err in
            if let err=err {self.report(1,"WebKit JS error: \(err)")}
            else {self.report(0,String(describing:value ?? ""))}
        }
    }
}
let app=NSApplication.shared
app.setActivationPolicy(.prohibited)
let probe=OfflineGame(file:URL(fileURLWithPath:CommandLine.arguments[1]).standardizedFileURL,output:URL(fileURLWithPath:CommandLine.arguments[2]).standardizedFileURL)
probe.run()
app.run()
