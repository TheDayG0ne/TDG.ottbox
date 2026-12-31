#import "TDGViewController.h"

@interface TDGViewController ()
@property (nonatomic, strong) UIWebView *webView;
@property (nonatomic, strong) UILabel *statusLabel;
@property (nonatomic, strong) NSTimer *retryTimer;
@end

@implementation TDGViewController

- (void)viewDidLoad {
    [super viewDidLoad];
    self.view.backgroundColor = [UIColor blackColor];

    self.webView = [[UIWebView alloc] initWithFrame:self.view.bounds];
    self.webView.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight;
    self.webView.delegate = self;
    self.webView.scalesPageToFit = YES;
    self.webView.backgroundColor = [UIColor blackColor];
    self.webView.opaque = NO;
    self.webView.scrollView.bounces = NO; /* keeps TV feel stable */
    [self.view addSubview:self.webView];

    self.statusLabel = [[UILabel alloc] initWithFrame:CGRectMake(20, 20, self.view.bounds.size.width - 40, 40)];
    self.statusLabel.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleBottomMargin;
    self.statusLabel.textColor = [UIColor colorWithWhite:0.85 alpha:1.0];
    self.statusLabel.backgroundColor = [UIColor clearColor];
    self.statusLabel.font = [UIFont systemFontOfSize:18];
    self.statusLabel.text = @"TDG.ottbox — загрузка интерфейса...";
    [self.view addSubview:self.statusLabel];

    [self loadInterface];
}

- (NSURL *)interfaceURL {
    NSString *url = [[[NSProcessInfo processInfo] environment] objectForKey:@"TDG_UI_URL"];
    if (url.length == 0) url = @"http://127.0.0.1:8080/";
    return [NSURL URLWithString:url];
}

- (void)loadInterface {
    NSURLRequest *req = [NSURLRequest requestWithURL:[self interfaceURL]
                                         cachePolicy:NSURLRequestReloadIgnoringLocalCacheData
                                     timeoutInterval:10];
    [self.webView loadRequest:req];
}

- (void)scheduleRetry {
    [self.retryTimer invalidate];
    self.retryTimer = [NSTimer scheduledTimerWithTimeInterval:3.0 target:self selector:@selector(loadInterface) userInfo:nil repeats:NO];
}

- (void)webViewDidFinishLoad:(UIWebView *)webView {
    (void)webView;
    self.statusLabel.hidden = YES;
    self.statusLabel.text = @"";
}

- (void)webView:(UIWebView *)webView didFailLoadWithError:(NSError *)error {
    (void)webView;
    if ([error.domain isEqualToString:NSURLErrorDomain] && error.code == NSURLErrorCancelled) return;
    self.statusLabel.hidden = NO;
    self.statusLabel.text = [NSString stringWithFormat:@"TDG.ottbox — ожидание сервиса (%@)", error.localizedDescription ?: @"ошибка"];
    [self scheduleRetry];
}

- (BOOL)prefersStatusBarHidden { return YES; }

@end
