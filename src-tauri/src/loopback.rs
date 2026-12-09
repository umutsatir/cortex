//! The loopback redirect of browser sign-ins (OAuth for installed apps): a tiny HTTP server
//! on 127.0.0.1 that waits for the provider to send the browser back with a code.

use std::collections::HashMap;

use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;

const DONE_PAGE: &str = r#"<!doctype html><html><head><meta charset="utf-8"><title>Cortex</title>
<style>body{font:15px -apple-system,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;color:#333}</style>
</head><body><div style="text-align:center"><h2>Cortex</h2><p>You can close this tab and return to Cortex.<br>Bu sekmeyi kapatıp Cortex'e dönebilirsiniz.</p></div></body></html>"#;

async fn respond(stream: &mut tokio::net::TcpStream, status: &str, body: &str) {
    let resp = format!(
        "HTTP/1.1 {status}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    // The browser tab only shows a courtesy page; the sign-in goes on either way.
    let _ = stream.write_all(resp.as_bytes()).await;
    let _ = stream.shutdown().await;
}

/// What a request to the loopback server means: `None` for stray hits (favicon, a stale tab
/// from an older attempt), otherwise the code or why the sign-in failed.
fn read_callback(path: &str, expected_state: &str, provider: &str) -> Option<Result<String, String>> {
    let url = url::Url::parse(&format!("http://127.0.0.1{path}")).ok()?;
    let q: HashMap<String, String> = url.query_pairs().into_owned().collect();
    // An error ends the sign-in even without our state (some providers drop it on errors); the
    // worst a stray request can do is cancel a sign-in. A code only counts with our state.
    if let Some(err) = q.get("error") {
        return Some(Err(if err == "access_denied" {
            format!("{provider} sign-in was cancelled")
        } else {
            format!("{provider} sign-in failed: {err}")
        }));
    }
    if q.get("state").map(String::as_str) != Some(expected_state) {
        return None;
    }
    q.get("code").map(|code| Ok(code.clone()))
}

/// Waits for the provider's redirect to `listener` and returns the auth code. Only a request
/// carrying `expected_state` counts, so another page can't hand us a code of its own.
pub async fn wait_for_code(listener: &TcpListener, expected_state: &str, provider: &str) -> Result<String, String> {
    loop {
        let (mut stream, _) = listener.accept().await.map_err(|e| e.to_string())?;
        let mut buf = vec![0u8; 8192];
        let mut len = 0;
        while len < buf.len() {
            let n = stream.read(&mut buf[len..]).await.map_err(|e| e.to_string())?;
            if n == 0 {
                break;
            }
            len += n;
            if buf[..len].windows(4).any(|w| w == b"\r\n\r\n") {
                break;
            }
        }
        let req = String::from_utf8_lossy(&buf[..len]);
        let path = req.lines().next().and_then(|l| l.split_whitespace().nth(1)).unwrap_or("/");
        match read_callback(path, expected_state, provider) {
            Some(result) => {
                respond(&mut stream, "200 OK", DONE_PAGE).await;
                return result;
            }
            None => respond(&mut stream, "404 Not Found", "").await,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn returns_the_code_for_our_state() {
        assert_eq!(read_callback("/?code=abc&state=s1", "s1", "Google"), Some(Ok("abc".into())));
        assert_eq!(read_callback("/auth/callback?state=s1&code=xyz", "s1", "Apple"), Some(Ok("xyz".into())));
    }

    #[test]
    fn ignores_other_requests() {
        assert_eq!(read_callback("/favicon.ico", "s1", "Google"), None);
        assert_eq!(read_callback("/?code=abc&state=other", "s1", "Google"), None);
        assert_eq!(read_callback("/?code=abc", "s1", "Google"), None);
    }

    #[test]
    fn reports_a_cancelled_or_failed_sign_in() {
        assert_eq!(
            read_callback("/?error=access_denied&state=s1", "s1", "Google"),
            Some(Err("Google sign-in was cancelled".into()))
        );
        assert_eq!(
            read_callback("/?error=server_error&state=s1", "s1", "Apple"),
            Some(Err("Apple sign-in failed: server_error".into()))
        );
        assert_eq!(
            read_callback("/?error=server_error", "s1", "Google"),
            Some(Err("Google sign-in failed: server_error".into()))
        );
    }
}
