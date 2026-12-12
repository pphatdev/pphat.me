/**
 * Page-load transform. A template remounts on every navigation (unlike a layout), so the
 * sheet re-plots each time: the page rises out of a top-down wipe. Header, footer and nav
 * live in the layout and stay put.
 */
export default function Template({ children }: Readonly<{ children: React.ReactNode }>) {
    return <div className="page-enter flex flex-1 flex-col">{children}</div>;
}
