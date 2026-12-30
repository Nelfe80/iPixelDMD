using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using System.Xml;
using System.Xml.XPath;

namespace IPixelDmd;

internal static class TextSource
{
    internal static async Task<string> ReadAsync(string path,string field,CancellationToken ct=default)
    {
        await using var file=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.ReadWrite|FileShare.Delete,4096,true);
        if(file.Length>2_000_000)throw new IOException(Lang.T("File exceeds 2 MB."));
        using var r=new StreamReader(file,new UTF8Encoding(false,true),true);
        return Select(await r.ReadToEndAsync(ct),Path.GetExtension(path).TrimStart('.'),field);
    }
    internal static string Select(string raw,string format,string field)
    {
        string? value=raw;
        if(format.Equals("json",StringComparison.OrdinalIgnoreCase))
        {
            using var doc=JsonDocument.Parse(raw);
            var el=doc.RootElement;
            foreach(string part in field.Trim().TrimStart('$').Replace("[",".").Replace("]","").Split('.',StringSplitOptions.RemoveEmptyEntries))
            {
                if(el.ValueKind==JsonValueKind.Array && int.TryParse(part,out int index) && index>=0 && index<el.GetArrayLength())el=el[index];
                else if(el.ValueKind!=JsonValueKind.Object || !el.TryGetProperty(part,out el))throw new InvalidDataException(Lang.T("Missing JSON field · ")+field);
            }
            if(el.ValueKind is JsonValueKind.Null or JsonValueKind.Array or JsonValueKind.Object)throw new InvalidDataException(Lang.T("Choose a JSON string, number or boolean."));
            value=el.ToString();
        }
        else if(format.Equals("xml",StringComparison.OrdinalIgnoreCase))
        {
            using var reader=XmlReader.Create(new StringReader(raw),new XmlReaderSettings{DtdProcessing=DtdProcessing.Prohibit,XmlResolver=null,MaxCharactersInDocument=2000000});
            var xml=new XPathDocument(reader).CreateNavigator();
            value=xml.SelectSingleNode(string.IsNullOrWhiteSpace(field)?"/*":field)?.Value;
            if(value==null)throw new InvalidDataException(Lang.T("Unknown XPath · ")+field);
        }
        string line=string.Join(" ",value.Split((char[]?)null,StringSplitOptions.RemoveEmptyEntries));
        if(line.Length==0)throw new InvalidDataException(Lang.T("Empty text."));
        return line.Length>120?line[..119]+"…":line;
    }
    internal static Frame Counter(Matrix size,bool open,bool english)=>Visuals.Text(open?(english?"OPEN":"OUVERT"):(english?"CLOSED":"FERMÉ"),size,open?0x00FF40:0xFF1010);
}
