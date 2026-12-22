# Fabrique « aliments.json » à partir de la table Ciqual 2025 de l'Anses.
#
# 1. Télécharger « Table_Ciqual_2025_FR_2025_11_03.xlsx » sur https://ciqual.anses.fr (page Téléchargement).
# 2. Dans PowerShell :  .\creer-aliments.ps1 -Source C:\...\Table_Ciqual_2025_FR_2025_11_03.xlsx
#
# Règles : « - » ou vide = inconnu (null). « traces » = 0. « < x » = x / 2.
# Énergie absente : 4 x protéines + 4 x glucides + 9 x lipides + 2 x fibres si tout est connu, sinon aliment exclu.
# Cette formule ignore l'alcool : sans énergie, un aliment n'est gardé que si l'Anses y note 0 g d'alcool.
param(
  [Parameter(Mandatory = $true)][string]$Source,
  [string]$Destination = (Join-Path $PSScriptRoot '..\aliments.json')
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$invariant = [Globalization.CultureInfo]::InvariantCulture

# Les colonnes gardées, reconnues par leur titre dans le fichier de l'Anses.
$colonnes = [ordered]@{
  groupe    = 'alim_grp_nom_fr'
  code      = 'alim_code'
  nom       = 'alim_nom_fr'
  energie   = 'Energie, Règlement UE N° 1169 2011 (kcal 100 g)'
  proteines = 'Protéines, N x 6.25 (g 100 g)' # le calcul du règlement européen, donc des emballages
  glucides  = 'Glucides (g 100 g)'
  lipides   = 'Lipides (g 100 g)'
  fibres    = 'Fibres alimentaires (g 100 g)'
  alcool    = 'Alcool (éthanol) (g 100 g)' # sert au contrôle, pas gardé
}

function Open-Entree($archive, $nom) {
  $reglages = New-Object Xml.XmlReaderSettings
  $reglages.DtdProcessing = 'Prohibit'
  [Xml.XmlReader]::Create($archive.GetEntry($nom).Open(), $reglages)
}

# Un fichier .xlsx est une archive : les textes d'un côté, les cases de l'autre.
$archive = [IO.Compression.ZipFile]::OpenRead((Resolve-Path $Source).Path)
try {
  $textes = New-Object Collections.Generic.List[string]
  $lecteur = Open-Entree $archive 'xl/sharedStrings.xml'
  $morceaux = New-Object Text.StringBuilder
  while (-not $lecteur.EOF) {
    if ($lecteur.NodeType -eq 'Element' -and $lecteur.LocalName -eq 't') {
      [void]$morceaux.Append($lecteur.ReadElementContentAsString())
      continue
    }
    if ($lecteur.NodeType -eq 'EndElement' -and $lecteur.LocalName -eq 'si') {
      $textes.Add($morceaux.ToString())
      [void]$morceaux.Clear()
    }
    [void]$lecteur.Read()
  }
  $lecteur.Dispose()

  $lignes = New-Object Collections.Generic.List[object]
  $lecteur = Open-Entree $archive 'xl/worksheets/sheet1.xml'
  $ligne = $null
  while (-not $lecteur.EOF) {
    if ($lecteur.NodeType -eq 'Element') {
      if ($lecteur.LocalName -eq 'row') { $ligne = @{}; $lignes.Add($ligne) }
      elseif ($lecteur.LocalName -eq 'c') { $case = $lecteur.GetAttribute('r') -replace '\d', ''; $type = $lecteur.GetAttribute('t') }
      elseif ($lecteur.LocalName -eq 'v' -or $lecteur.LocalName -eq 't') {
        $valeur = $lecteur.ReadElementContentAsString()
        $ligne[$case] = if ($type -eq 's') { $textes[[int]$valeur] } else { $valeur }
        continue
      }
    }
    [void]$lecteur.Read()
  }
  $lecteur.Dispose()
} finally { $archive.Dispose() }

$simplifier = { param($t) ($t -replace '\s+', ' ').Trim() }
$place = @{}
foreach ($nom in $colonnes.Keys) {
  $trouvees = @($lignes[0].Keys | Where-Object { (& $simplifier $lignes[0][$_]) -eq $colonnes[$nom] })
  if ($trouvees.Count -ne 1) {
    throw "Colonne introuvable : $($colonnes[$nom]). Titres du fichier : $((($lignes[0].Values | ForEach-Object { & $simplifier $_ }) | Sort-Object) -join ' | ')"
  }
  $place[$nom] = $trouvees[0]
}

$compte = @{ inconnues = 0; traces = 0; seuils = 0 }
function Read-Valeur($texte) {
  $t = ([string]$texte).Trim().Replace(',', '.')
  if ($t -eq '' -or $t -eq '-') { $compte.inconnues++; return $null }
  if ($t -eq 'traces') { $compte.traces++; return [decimal]0 }
  $moitie = $t.StartsWith('<')
  $nombre = [decimal]::Parse($t.TrimStart('<').Trim(), [Globalization.NumberStyles]::Float, $invariant)
  if ($moitie) { $compte.seuils++; return $nombre / 2 }
  $nombre
}
# Le fichier contient des restes d'arrondi informatique (0.30000000000000004) : on garde 6 décimales.
function Write-Valeur($n) { if ($null -eq $n) { 'null' } else { ([Math]::Round($n, 6)).ToString('0.######', $invariant) } }
function Write-Texte($t) { '"' + $t.Replace('\', '\\').Replace('"', '\"') + '"' }

$groupes = New-Object Collections.Generic.List[string]
$sortie = New-Object Collections.Generic.List[string]
$calcules = @()
$exclus = @()
foreach ($l in ($lignes | Select-Object -Skip 1)) {
  $nom = & $simplifier $l[$place.nom]
  if (-not $nom) { continue }
  $groupe = & $simplifier $l[$place.groupe]
  $n = @{}
  foreach ($c in 'energie', 'proteines', 'glucides', 'lipides', 'fibres') { $n[$c] = Read-Valeur $l[$place[$c]] }
  if ($null -eq $n.energie) {
    if ($null -eq $n.proteines -or $null -eq $n.glucides -or $null -eq $n.lipides -or $null -eq $n.fibres -or
      ([string]$l[$place.alcool]).Trim() -ne '0') { $exclus += $nom; continue }
    $n.energie = 4 * $n.proteines + 4 * $n.glucides + 9 * $n.lipides + 2 * $n.fibres
    $calcules += $nom
  }
  if (-not $groupes.Contains($groupe)) { $groupes.Add($groupe) }
  $sortie.Add('[' + ((@([string][int]$l[$place.code], (Write-Texte $nom), $groupes.IndexOf($groupe)) +
    @('energie', 'proteines', 'glucides', 'lipides', 'fibres' | ForEach-Object { Write-Valeur $n[$_] })) -join ',') + ']')
}

$contenu = @(
  '{"source":"Anses. 2025. Table de composition nutritionnelle des aliments Ciqual",'
  '"version":"Ciqual 2025, fichier du 3 novembre 2025","adresse":"https://doi.org/10.57745/RDMHWY","licence":"Licence Ouverte",'
  '"colonnes":["code","nom","groupe","kcal","proteines","glucides","lipides","fibres"],'
  ('"groupes":[' + (($groupes | ForEach-Object { Write-Texte $_ }) -join ',') + '],')
  '"aliments":['
  ($sortie -join ",`n")
  ']}'
) -join "`n"
$chemin = [IO.Path]::GetFullPath($Destination)
[IO.File]::WriteAllText($chemin, $contenu + "`n", (New-Object Text.UTF8Encoding $false))

"Lignes lues : $($lignes.Count - 1). Aliments gardés : $($sortie.Count)."
"Énergie calculée : $($calcules.Count). Exclus : $($exclus.Count)."
"Valeurs inconnues : $($compte.inconnues). Traces : $($compte.traces). « < x » : $($compte.seuils)."
"Exclus :"; $exclus
"Calculés :"; $calcules
