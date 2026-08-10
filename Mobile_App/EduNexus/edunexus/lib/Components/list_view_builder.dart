import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:flutter/material.dart';

/// **Function to format ISO date into a readable format**
String formatDate(String? dateString) {
  if (dateString == null || dateString.isEmpty) {
    return "N/A"; // Handle missing dates
  }
  try {
    DateTime dateTime;
    if (dateString.contains("T")) {
      // Handle full datetime (ISO 8601 format with time)
      String cleanedDate =
          dateString.split('.')[0] + "Z"; // Remove extra precision
      dateTime = DateTime.parse(cleanedDate).toLocal();
      return DateFormat(
        "dd MMM yyyy, hh:mm a",
      ).format(dateTime); // Example: 20 Mar 2025, 06:51 PM
    } else {
      // Handle date-only format (YYYY-MM-DD)
      dateTime = DateTime.parse(dateString);
      return DateFormat("dd MMM yyyy").format(dateTime); // Example: 31 Mar 2025
    }
  } catch (e) {
    print("Error parsing date: $e");
    return "Invalid Date"; // Gracefully handle errors
  }
}

/// **Function to open URL in browser**
Future<void> openUrl(String url) async {
  final Uri uri = Uri.parse(url);
  if (!await launchUrl(uri, mode: LaunchMode.externalApplication)) {
    throw "Could not open URL: $url";
  }
}

/// **Function to dynamically build ListTiles**
List<Widget> buildListTiles(
  Map<String, dynamic> record, {
  Function? toggleStar,
  bool? isStarred,
}) {
  List<Widget> tiles = [];

  // Main tile for Institution Name (always visible)
  tiles.add(
    ListTile(
      title: Text(
        record["institution_name"] ?? "Unknown Institution",
        style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
      ),
      trailing:
          (toggleStar != null && isStarred != null)
              ? IconButton(
                icon: Icon(
                  isStarred ? Icons.star : Icons.star_border,
                  color: isStarred ? Colors.yellow : Colors.grey,
                ),
                onPressed: () => toggleStar(record),
              )
              : null, // If toggleStar or isStarred is not provided, no star icon is shown
    ),
  );

  // Collect all other details inside a list
  List<Widget> details = [];

  void addDetail(String title, dynamic value, {bool isUrl = false}) {
    if (value != null &&
        !(value is List && value.isEmpty) &&
        value.toString().isNotEmpty) {
      details.add(
        ListTile(
          dense: true,
          contentPadding: EdgeInsets.symmetric(horizontal: 16),
          title: Text(
            title,
            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
          ),
          subtitle:
              isUrl
                  ? InkWell(
                    onTap: () => openUrl(value),
                    child: Text(
                      value,
                      style: TextStyle(
                        color: Colors.blue,
                        fontSize: 13,
                        decoration: TextDecoration.underline,
                        decorationColor: Colors.blue,
                      ),
                    ),
                  )
                  : value is List
                  ? Text(value.join(", "), style: TextStyle(fontSize: 13))
                  : Text(value.toString(), style: TextStyle(fontSize: 13)),
        ),
      );
    }
  }

  addDetail("State", record["state"]);
  addDetail("Program", record["program"]);
  addDetail("Admission Level", record["admission_level"]);
  addDetail("Admission Type", record["admission_type"]);
  addDetail("Data Source URL", record["data_source_url"], isUrl: true);
  addDetail("Eligibility Criteria", record["eligibility_criteria"]);
  addDetail("Form Fee", record["form_fee"]);
  addDetail("Payment Modes", record["payment_modes"]);
  addDetail("Form Submission URL", record["form_submission_url"], isUrl: true);
  addDetail("Last Updated", formatDate(record["last_updated"]));

  // Handling nested JSON (Admission Schedule)
  if (record.containsKey("admission_schedule")) {
    Map<String, dynamic> schedule = record["admission_schedule"];
    addDetail(
      "Application Start Date",
      formatDate(schedule["application_start_date"]),
    );
    addDetail(
      "Application End Date",
      formatDate(schedule["application_end_date"]),
    );
    addDetail("Exam Date", formatDate(schedule["exam_date"]));
  }

  tiles.add(
    Container(
      margin: EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(10),
        boxShadow: [
          BoxShadow(
            color: Colors.grey.withOpacity(0.1),
            spreadRadius: 1,
            blurRadius: 2,
            offset: Offset(0, 1),
          ),
        ],
      ),
      child: Theme(
        data: ThemeData(dividerColor: Colors.transparent),
        child: ExpansionTile(
          tilePadding: EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          title: Text(
            "View Details",
            style: TextStyle(color: Colors.blue, fontSize: 16),
          ),
          childrenPadding: EdgeInsets.symmetric(horizontal: 10, vertical: 5),
          children: details,
        ),
      ),
    ),
  );

  return tiles;
}
