# Usage: Rscript scripts/reference-months.R INPUT_RDS_DIRECTORY OUTPUT_TSV_DIRECTORY
args <- commandArgs(trailingOnly = TRUE)
stopifnot(length(args) == 2)
dir.create(args[2], recursive = TRUE, showWarnings = FALSE)
for (i in seq_along(month.name)) {
  input <- file.path(args[1], paste0(tolower(month.name[i]), ".RDS"))
  grid <- readRDS(input)
  counts <- grid$obs_with_abund + grid$obs_with_x
  stopifnot(all(grid$MONTH == i), !anyDuplicated(grid[c("grid_id","SCIENTIFIC_NAME")]),
            all(grid$total_checklists >= 50), all(counts > 0))
  rows <- data.frame(cell = grid$grid_id, sci = grid$SCIENTIFIC_NAME,
                     observed = counts, n = grid$total_checklists)
  write.table(rows, file.path(args[2], sprintf("ref-%02d.tsv", i)),
              sep = "\t", row.names = FALSE, quote = FALSE, fileEncoding = "UTF-8")
}
