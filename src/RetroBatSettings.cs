using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Xml;
using System.Xml.Linq;

namespace IPixelDmd;

/// EmulationStation stores system defaults and individual table overrides
/// in the same XML. Only the two system defaults belong to this wizard.
internal sealed class RetroBatSettings
{
    internal const string Legacy="es_settings.cfg", Games="es_gamesettings.cfg";
    internal const string Visual="vpinball",Future="fpinball";
    private readonly bool _games;
    private readonly XDocument _document;
    private readonly XElement _root;
    private readonly byte[] _input;
    private readonly Encoding _encoding;
    private readonly string _nl;
    private bool _changed;

    internal RetroBatSettings(string file,byte[] input)
    {
        _games=Path.GetFileName(file).Equals(Games,StringComparison.OrdinalIgnoreCase);
        _input=input;
        using var stream=new MemoryStream(input);
        using var reader=XmlReader.Create(stream,new XmlReaderSettings{DtdProcessing=DtdProcessing.Prohibit,XmlResolver=null});
        _document=XDocument.Load(reader,LoadOptions.PreserveWhitespace);
        _root=_document.Root!;
        if(_games?(_root.Name!="systemSettings" && _root.Name!="gameSettings"):_root.Name!="config")
            throw new InvalidDataException("RetroBat XML · "+file);
        _encoding=input.AsSpan().StartsWith(Encoding.Unicode.Preamble)?Encoding.Unicode:
            input.AsSpan().StartsWith(Encoding.BigEndianUnicode.Preamble)?Encoding.BigEndianUnicode:
            new UTF8Encoding(input.AsSpan().StartsWith(Encoding.UTF8.Preamble),true);
        _nl=_encoding.GetString(input).Contains("\r\n")?"\r\n":"\n";
    }

    private static string Key(string system)=>system switch{
        Visual=>"vpmame_dmd",Future=>"fpinball_dmdext",_=>throw new InvalidDataException(system)
    };
    private XElement? Group(string system)=>_root.Elements("system").SingleOrDefault(e=>(string?)e.Attribute("name")==system);
    private XElement? Setting(string system)
    {
        string key=Key(system);
        if(!_games)return _root.Elements().SingleOrDefault(e=>(string?)e.Attribute("name")==system+"."+key);
        return Group(system)?.Elements("setting").SingleOrDefault(e=>(string?)e.Attribute("name")==key &&
            string.IsNullOrEmpty((string?)e.Attribute("game")));
    }
    internal bool Has(string system)=>Setting(system)!=null;

    internal int Overrides(string system)
    {
        string key=Key(system);
        if(!_games)return _root.Elements().Count(e=>(string?)e.Attribute("name") is string n &&
            n.StartsWith(system+"[\"",StringComparison.Ordinal) && n.EndsWith("]."+key,StringComparison.Ordinal));
        return Group(system)?.Descendants("setting").Count(e=>(string?)e.Attribute("name")==key &&
            (e.Parent?.Name=="game"||!string.IsNullOrEmpty((string?)e.Attribute("game"))))??0;
    }

    private static void Append(XElement parent,XElement item,int indent)
    {
        string pad="\n"+new string('\t',indent);
        if(parent.LastNode is XText tail && string.IsNullOrWhiteSpace(tail.Value))
            tail.AddBeforeSelf(pad,item);
        else parent.Add(pad,item,pad[..^1]);
    }
    private static void Remove(XElement element)
    {
        if(element.PreviousNode is XText pad && string.IsNullOrWhiteSpace(pad.Value))pad.Remove();
        element.Remove();
    }

    internal bool Set(string system,RetroBatSettings? restore=null)
    {
        var current=Setting(system);
        var original=restore?.Setting(system);
        string? value=(string?)current?.Attribute("value");
        if(restore==null)
        {
            if(value?.ToLowerInvariant() is "true" or "1" or "yes" or "enabled" or "on")return false;
            if(current!=null)current.SetAttributeValue("value",current.Name=="bool"?"true":"1");
            else if(_games)
            {
                var group=Group(system);
                if(group==null)
                {
                    group=new XElement("system",new XAttribute("name",system));
                    Append(_root,group,1);
                }
                Append(group,new XElement("setting",new XAttribute("name",Key(system)),new XAttribute("value","1")),2);
            }
            else Append(_root,new XElement("string",new XAttribute("name",system+"."+Key(system)),new XAttribute("value","1")),1);
        }
        else
        {
            // Leave settings deliberately changed after setup alone.
            if(current==null || value?.ToLowerInvariant() is not ("1" or "true"))return false;
            if(original==null)
            {
                Remove(current);
                if(_games && restore.Group(system)==null && Group(system) is XElement group &&
                   group.Attributes().Count()==1 && group.Nodes().All(n=>n is XText t && string.IsNullOrWhiteSpace(t.Value)))Remove(group);
            }
            else current.SetAttributeValue("value",(string?)original.Attribute("value"));
        }
        _changed=true;
        return true;
    }

    internal byte[] Bytes()
    {
        if(!_changed)return _input;
        using var output=new MemoryStream();
        using(var writer=XmlWriter.Create(output,new XmlWriterSettings{
            Encoding=_encoding,Indent=false,NewLineChars=_nl,NewLineHandling=NewLineHandling.Replace,
            OmitXmlDeclaration=_document.Declaration==null
        }))_document.Save(writer);
        return output.ToArray();
    }
}
