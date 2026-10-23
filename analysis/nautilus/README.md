# Confronto delle spirali sul Nautilus della foto

Analisi esplorativa del 23 ottobre 2026. La foto originale misura **2240 × 1693 pixel**.
Il confronto riguarda questa immagine e il bordo scelto, non l'intera specie.

![Punti e curve confrontate](comparison.png)

## Risultati

| Modello | Scarto medio | RMSE | Scarto massimo |
| --- | ---: | ---: | ---: |
| Archi di Fibonacci | 96,8 px | 124,2 px | 245,6 px |
| Archi con progressione geometrica arrotondata | 7,2 px | 8,9 px | 22,9 px |
| Spirale logaritmica continua | 7,8 px | 9,5 px | 24,2 px |

Gli scarti sono distanze euclidee minime dai **40 punti manuali** alla curva,
in pixel originali. Ogni punto ha lo stesso peso. La media non è quindi una
media uniforme lungo tutta la lunghezza del contorno. Gli stessi punti sono
usati per adattare e valutare le curve: si tratta di errore di adattamento,
non di una misura di capacità predittiva su dati indipendenti.

La costruzione di Fibonacci si adatta molto peggio ai punti selezionati.
Le altre due costruzioni danno risultati vicini. I circa **0,6 px** di differenza
nello scarto medio non bastano a stabilire una superiorità del modello ad archi:
la selezione manuale del bordo non è stata replicata da osservatori indipendenti,
l'incertezza di digitizzazione non è stata stimata e il modello geometrico ha
un parametro di forma in più rispetto al logaritmico qui adottato.

## Parametri trovati

- Archi geometrici: **q ≈ 1,3224**, da interpretare prudentemente come circa 1,32.
- Logaritmica: crescita radiale equivalente di **circa 1,324 per quarto di giro**.
- Polo logaritmico stimato: **(886,8; 593,6)** nelle coordinate originali.
- Formula logaritmica adottata, con y verso il basso e θ crescente verso l'interno:
  `x = 886,8 + r cos(θ)`, `y = 593,6 + r sin(θ)`,
  `r = 1222,1 exp(−0,178716 θ)`.
  L'angolo è svolto in modo continuo per distinguere i giri; il valore di a
  dipende dalla scelta dell'origine angolare.

Il polo è stato stimato, non imposto dalla croce nera stampata nella foto.
Per gli archi si sono adattati traslazione, rotazione e scala uniforme;
per la geometrica si è adattato anche q. Gli scarti si riferiscono alle curve
adattate ai punti, non alle regolazioni manuali scelte dall'utente nell'app.
Il pulsante “Allinea alla foto” ora riproduce l'adattamento senza arrotondamento
descritto nell'aggiornamento in fondo a questa relazione.

## Procedura riproducibile

1. Sono stati selezionati manualmente punti sulla parete continua della spirale,
   dall'apertura esterna verso il centro, evitando i punti nascosti dagli assi.
   I setti delle camere, i riflessi e le ombre non sono il bordo da seguire.
   I punti numerati nell'immagine consentono di controllare questa scelta.
2. Le coordinate selezionate nell'anteprima 1820 × 1376 sono state convertite
   separatamente in x e y alle dimensioni originali. Sono salvate in `landmarks.csv`.
3. Fibonacci e geometrica usano 24 archi con la stessa costruzione circolare
   connessa del codice dell'app. Fibonacci parte da 1, 1. La geometrica usa
   `floor(q^n + 0,5)`, equivalente all'arrotondamento JavaScript per valori positivi.
   L'algoritmo non impone deformazioni anisotrope.
4. Gli archi sono adattati mediante proiezioni alternate e una trasformazione
   di similitudine, con 12 rotazioni iniziali. q viene cercato fra 1,20 e 1,45
   con passo iniziale 0,005 e affinamento locale a 0,0001. L'ottimizzazione
   numerica non costituisce una prova di ottimo globale.
5. Per la logaritmica si minimizzano le distanze euclidee, adattando polo,
   ampiezza, crescita e posizione angolare dei punti sulla curva, mantenendo
   l'ordine dei giri.
6. Le distanze finali sono calcolate sui segmenti delle curve campionate.
   Raddoppiando la densità finale degli archi, la variazione di ogni distanza
   è inferiore a 0,05 px. Questa verifica riguarda l'errore numerico, non
   l'accuratezza del tracciamento fotografico.

Per ripetere il calcolo dalla cartella del progetto:

```powershell
python analysis/nautilus/measure.py
```

Servono Python, NumPy, SciPy, Matplotlib e Pillow. Il programma genera
`comparison.png`, `landmarks.csv`, `residuals.csv` e `results.json`.
Non modifica l'applicazione.

## Limiti

Il bordo ha spessore, ombre e riflessi: i punti sono una digitizzazione manuale
approssimata, non un rilevamento certificato. La densità dei punti non è uniforme.
La foto può introdurre effetti prospettici e non include una scala fisica:
non si possono ricavare millimetri da questi risultati. L'intera curva reale
fra i punti non è stata misurata. Le continuazioni delle curve mostrate oltre
il tratto campionato non rappresentano ulteriori misurazioni.

Per scegliere in modo più rigoroso fra logaritmica e archi geometrici servirebbe
un tracciamento più fitto e indipendente, con una stima dell'incertezza del bordo.

## Aggiornamento: raggi senza arrotondamento

Gli stessi 40 punti sono stati usati anche per adattare 24 archi con raggi
`q^n` senza arrotondamento. Il valore trovato è **q ≈ 1,32337**, impostato
nell'app a **1,3234** per rispettare il passo del cursore.
Lo scarto medio è **7,7 px**, il RMSE **9,4 px** e lo scarto massimo **23,6 px**.
Valgono gli stessi limiti del tracciamento manuale: la piccola differenza
rispetto agli altri modelli vicini non prova una superiorità dell'arrotondamento.

La calibrazione è riproducibile con:

```powershell
python analysis/nautilus/fit_unrounded.py
```

Il risultato e la trasformazione stimata sono salvati in `unrounded-results.json`.
L'app parte con raggi arrotondati e consente di disattivare “Arrotonda i raggi”
mantenendo lo stesso q, per isolare visivamente l'effetto dell'arrotondamento.

“Allinea alla foto” ripristina 24 termini, q = 1,3234,
origine, scala e rotazione della calibrazione, mantenendo la scelta corrente
di arrotondamento. I valori di errore qui riportati riguardano i raggi senza arrotondamento. La trasformazione è stata
riadattata al q del cursore; scarto medio 7,687 px e massimo 23,574 px sulle
curve campionate densamente. Il disegno SVG a 32 segmenti per arco introduce
una piccola differenza di campionamento, verificata dai test sui punti.
Le coordinate fotografiche vengono convertite usando le dimensioni reali
2240 × 1693 e lo stesso centraggio dell'immagine SVG.

Scala, rotazione e termini sono indipendenti. “Mostra tutta la spirale” applica
una nuova scala solo quando viene premuto e non cambia orientamento o crescita.
