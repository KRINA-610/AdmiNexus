class SearchLogic {
  static List<dynamic> search(List<dynamic> records, String query) {
    if (query.isEmpty) return records;

    query = query.toLowerCase();
    return records.where((record) {
      final institutionName = record["institution_name"]?.toLowerCase() ?? "";
      final state = record["state"]?.toLowerCase() ?? "";
      return institutionName.contains(query) || state.contains(query);
    }).toList();
  }
}
