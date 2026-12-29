---
layout: page
title: OBIS Contact page
permalink: /contact/
---

<div class="section-light">

<h1>OBIS Contact page</h1>

<p>For general enquiries and technical questions, contact the OBIS Secretariat at <a href="mailto:helpdesk@obis.org">helpdesk@obis.org</a>.</p>

{% comment %}
  Nodes in alphabetical order, ignoring a leading "OBIS " or "OBIS-" so that
  OBIS Argentina sorts under A, then a leading "GBIF " so that
  OBIS-GBIF Norway sorts under N. The Secretariat comes first.
{% endcomment %}
{% assign nodes = site.data.obis_subgroups['386'] %}
{% assign sort_keys = "" | split: "" %}
{% for node in nodes %}
  {% assign sort_name = node.groupname | downcase | strip %}
  {% assign sort_prefix = sort_name | slice: 0, 5 %}
  {% if sort_prefix == "obis " or sort_prefix == "obis-" %}{% assign sort_name = sort_name | slice: 5, 200 %}{% endif %}
  {% assign sort_prefix = sort_name | slice: 0, 5 %}
  {% if sort_prefix == "gbif " %}{% assign sort_name = sort_name | slice: 5, 200 %}{% endif %}
  {% if sort_name == "secretariat" %}{% assign sort_name = "0" %}{% endif %}
  {% assign sort_key = sort_name | append: "|" | append: forloop.index0 %}
  {% assign sort_keys = sort_keys | push: sort_key %}
{% endfor %}
{% assign sort_keys = sort_keys | sort %}

{% for sort_key in sort_keys %}
{% assign node_index = sort_key | split: "|" | last | plus: 0 %}
{% assign node = nodes[node_index] %}
  <section class="section-superdense">
    <h4 class="nodename">{{ node.groupname }}</h4>
    <p>
    {% if node.url %}
        <a href="{{ node.url }}" target="_blank">Website</a> | 
    {% endif %}
    <a href="/node/{{ node.id }}" target="_blank">Node page</a>
    </p>

    <div class="row contacts">
        {% for contact in node.members %}
        <div class="col-md-3 contact">
            <p><b><a href="https://oceanexpert.org/expert/{{ contact.idInd }}" target="_blank">{{ contact.fname }} {{ contact.lname }}</a></b>
            {% if contact.groupRole and contact.groupRole != "" %}
            <br/><span class="contact-role">{{ contact.groupRole }}</span>
            {% endif %}
            {% if contact.email1 %}
            <br/><span class="contact-email">{{ contact.email1 }}</span>
            {% endif %}
            </p>
        </div>
        {% endfor %}
    </div>
  </section>
{% endfor %}

</div>