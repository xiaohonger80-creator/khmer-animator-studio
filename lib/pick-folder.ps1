# Opens the Windows "select folder" window and prints the chosen path (nothing when cancelled).
# Input through environment: KAS_START (folder to open in), KAS_TITLE (window title).
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
Add-Type -AssemblyName System.Windows.Forms
Add-Type -ReferencedAssemblies System.Windows.Forms -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Windows.Forms;

[ComImport, Guid("43826d1e-e718-42ee-bc55-a1e261c37bfe"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IShellItem {
  void BindToHandler(); void GetParent();
  void GetDisplayName(uint kind, [MarshalAs(UnmanagedType.LPWStr)] out string name);
}
[ComImport, Guid("42f85136-db7e-439c-85f1-e4075d135fc8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IFileDialog {
  [PreserveSig] int Show(IntPtr owner);
  void SetFileTypes(); void SetFileTypeIndex(); void GetFileTypeIndex(); void Advise(); void Unadvise();
  void SetOptions(uint o); void GetOptions(out uint o);
  void SetDefaultFolder(IShellItem i); void SetFolder(IShellItem i); void GetFolder(); void GetCurrentSelection();
  void SetFileName(); void GetFileName(); void SetTitle([MarshalAs(UnmanagedType.LPWStr)] string t);
  void SetOkButtonLabel(); void SetFileNameLabel(); void GetResult(out IShellItem i);
}
public static class FolderPicker {
  [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)]
  static extern void SHCreateItemFromParsingName(string path, IntPtr ctx, [MarshalAs(UnmanagedType.LPStruct)] Guid id, out IShellItem item);
  public static string Pick(string start, string title) {
    var d = (IFileDialog)Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("DC1C5A9C-E88A-4dde-A5A1-60F82A20AEF7")));
    uint o; d.GetOptions(out o); d.SetOptions(o | 0x20 | 0x40); // folders only, real file system only
    if (!String.IsNullOrEmpty(title)) d.SetTitle(title);
    try { IShellItem s; SHCreateItemFromParsingName(start, IntPtr.Zero, typeof(IShellItem).GUID, out s); d.SetFolder(s); } catch { }
    // An invisible topmost owner keeps the window in front of the browser.
    using (var f = new Form { TopMost = true, ShowInTaskbar = false, Opacity = 0, StartPosition = FormStartPosition.CenterScreen }) {
      f.Show(); f.Activate();
      int hr = d.Show(f.Handle);
      if (hr == unchecked((int)0x800704C7)) return ""; // cancelled
      Marshal.ThrowExceptionForHR(hr);
    }
    IShellItem r; d.GetResult(out r); string p; r.GetDisplayName(0x80058000, out p); return p;
  }
}
'@
[Console]::Out.Write([FolderPicker]::Pick($env:KAS_START, $env:KAS_TITLE))
