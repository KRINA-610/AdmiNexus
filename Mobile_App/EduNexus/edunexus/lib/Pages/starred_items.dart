// File: lib/starred_items_screen.dart
import 'package:flutter/material.dart';
import 'package:edunexus/Components/list_view_builder.dart'; // Ensure buildListTiles is exported here

class StarredItemsScreen extends StatelessWidget {
  final List<Map<String, dynamic>> starredItems;

  const StarredItemsScreen(this.starredItems, {Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text("Starred Items")),
      body: starredItems.isEmpty
          ? Center(
        child: Text(
          "No starred items yet.",
          style: TextStyle(fontSize: 16, color: Colors.black54),
        ),
      )
          : ListView.builder(
        itemCount: starredItems.length,
        itemBuilder: (context, index) {
          final record = starredItems[index];
          return Container(
            margin: EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: Colors.blue.shade50, // Matches your theme card background
              borderRadius: BorderRadius.circular(15), // Uniform rounded corners
              boxShadow: [
                BoxShadow(
                  color: Colors.grey.withOpacity(0.1),
                  spreadRadius: 1,
                  blurRadius: 2,
                  offset: Offset(0, 1),
                ),
              ],
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(15),
              clipBehavior: Clip.hardEdge,
              child: Material(
                color: Colors.transparent,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    ...buildListTiles(record),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}
