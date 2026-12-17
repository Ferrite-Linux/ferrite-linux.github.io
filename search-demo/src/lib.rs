//! Ferrite's launcher search, for the website. `search.rs` and `eval.rs` are
//! copied unchanged from Ferrite (crates/ferrite-ui and crates/ferrite-calc);
//! `results` orders the matches the way the launcher does
//! (crates/ferrite-comp/src/shell.rs, draw_launcher).

#[allow(dead_code)]
mod eval;
#[allow(dead_code)]
mod search;

// What search.rs expects from ferrite-ui. The page draws its own badges.
#[derive(Clone, Copy)]
pub enum Glyph {
    Home, Palette, Display, Volume, Battery, Wifi, Bluetooth, Printer, Keyboard,
    Command, Bell, Accessibility, Users, Clock, Info, Gear,
}
#[derive(Clone, Copy)]
pub enum Hue {
    Rust, Violet, Ocean, Rose, Moss, Teal, Slate, Amber,
}

/// The apps Ferrite comes with: name, comment, icon.
const APPS: &[(&str, &str, &str)] = &[
    ("Alacritty", "A fast, cross-platform, OpenGL terminal emulator", "alacritty"),
    ("Archives", "Open, extract and make zip, tar and 7z files", "ferrite-archives"),
    ("Calculator", "Sums, scientific functions and conversions", "ferrite-calc"),
    ("Disks", "Drives, partitions, formatting and drive health", "ferrite-disks"),
    ("Documents", "Read PDF documents", "ferrite-docs"),
    ("Files", "Browse and organise your files", "ferrite-files"),
    ("Firefox", "Browse the Web", "firefox"),
    ("Images", "Look at photos and pictures", "ferrite-images"),
    ("Media", "Play videos and music", "ferrite-media"),
    ("Osmium", "Install and update apps and Ferrite", "osmium"),
    ("Scanner", "Scan documents and photos", "ferrite-scan"),
    ("Settings", "Appearance, displays, keyboard, network, time", "ferrite-settings"),
    ("Task Manager", "See what's running and how busy the computer is", "ferrite-tasks"),
    ("Text Editor", "Write notes, code and plain text", "ferrite-text"),
];

fn name_rank(name: &str, q: &str) -> u8 {
    let name = name.to_lowercase();
    if name == q {
        0
    } else if name.starts_with(q) {
        1
    } else {
        2
    }
}

fn calculation(q: &str) -> Option<String> {
    let expression = q.strip_prefix('=').unwrap_or(q);
    if expression.len() > 128
        || !expression.contains(|c: char| c.is_ascii_digit())
        || !expression.contains(['+', '-', '*', '/', '×', '÷', '^', '%', '('])
    {
        return None;
    }
    eval::eval(expression, 0., false).ok().map(eval::format)
}

/// One result per line: kind, name, comment and icon, separated by tabs.
pub fn results(query: &str) -> String {
    let q = query.trim().to_lowercase();
    if q.is_empty() {
        return String::new();
    }
    let mut first: Vec<[String; 4]> = search::find(&q)
        .into_iter()
        .map(|d| {
            if d.software() {
                let with = d.alternatives.join(", ");
                ["apps".into(), d.label.into(), "Osmium  ›  Find alternatives".into(), with]
            } else {
                let page = search::page_details(d.page).0;
                ["setting".into(), d.label.into(), format!("Settings  ›  {page}"), d.page.into()]
            }
        })
        .collect();
    if let Some(answer) = calculation(&q) {
        first.insert(0, ["sum".into(), format!("= {answer}"), "Calculator".into(), "ferrite-calc".into()]);
    }
    let mut apps: Vec<_> = APPS
        .iter()
        .filter(|a| a.0.to_lowercase().contains(&q) || a.1.to_lowercase().contains(&q))
        .collect();
    apps.sort_by_key(|a| name_rank(a.0, &q));
    // A sum, or a setting's whole name, goes before half an app name.
    let sure = first.first().is_some_and(|d| d[0] == "sum" || d[1].to_lowercase() == q);
    let at = apps.iter().take_while(|a| name_rank(a.0, &q) <= u8::from(!sure)).count();
    let mut all: Vec<[String; 4]> =
        apps.iter().map(|a| ["app".into(), a.0.into(), a.1.into(), a.2.into()]).collect();
    all.splice(at..at, first);
    all.iter().map(|r| r.join("\t")).collect::<Vec<_>>().join("\n")
}

/// Memory for the page to write the query into.
#[unsafe(no_mangle)]
pub extern "C" fn room(len: usize) -> *mut u8 {
    Box::leak(vec![0u8; len].into_boxed_slice()).as_mut_ptr()
}

/// Search for the `len` bytes of UTF-8 at `ptr` (from `room`, freed here).
/// The answer is at the returned address: its length (u32), then its text.
/// It stays there until the next call.
///
/// # Safety
/// `ptr` and `len` must come from one `room` call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn find(ptr: *mut u8, len: usize) -> *const u8 {
    static mut OUT: Vec<u8> = Vec::new();
    let query = unsafe { Box::from_raw(std::ptr::slice_from_raw_parts_mut(ptr, len)) };
    let text = results(&String::from_utf8_lossy(&query));
    let mut out = (text.len() as u32).to_le_bytes().to_vec();
    out.extend(text.as_bytes());
    unsafe {
        OUT = out;
        (*std::ptr::addr_of!(OUT)).as_ptr()
    }
}

#[cfg(test)]
mod tests {
    use super::results;

    #[test]
    fn like_the_launcher() {
        for (q, first) in [
            ("make computer faster", "setting\tPower mode"),
            ("di", "app\tDisks"),
            ("12 * 8", "sum\t= 96"),
            ("photoshop", "apps\tPhoto editors"),
            ("dim screen", "setting\tBrightness"),
        ] {
            assert!(results(q).starts_with(first), "{q}: {}", results(q));
        }
        assert_eq!(results("zzzz"), "");
    }
}
